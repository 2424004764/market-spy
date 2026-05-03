// 登录管理模块 - Cloudflare Workers HTTP API 版本
// 替代原 uniCloud 云对象调用

// TODO: 部署后替换为实际的 Cloudflare Workers 域名
const DEV_API = 'http://127.0.0.1:8787'
const PROD_API = 'https://market-spy.fologde.com'  // 实际部署域名

const API_BASE = process.env.NODE_ENV === 'development' ? DEV_API : PROD_API

var STORAGE_KEY_TOKEN = 'auth_token';
var LOGIN_EXPIRE_CODE = 'NOT_LOGIN';

var isLogining = false;
var loginCallbacks = [];
var currentToken = '';

function getLocalToken() {
  try {
    return uni.getStorageSync(STORAGE_KEY_TOKEN) || '';
  } catch (e) {
    return '';
  }
}

function saveToken(token) {
  try {
    uni.setStorageSync(STORAGE_KEY_TOKEN, token);
    currentToken = token;
  } catch (e) {
    console.log('保存 token 失败:', e);
  }
}

function clearToken() {
  try {
    uni.removeStorageSync(STORAGE_KEY_TOKEN);
    currentToken = '';
  } catch (e) {
    console.log('清除 token 失败:', e);
  }
}

function getCurrentToken() {
  if (!currentToken) {
    currentToken = getLocalToken();
  }
  return currentToken;
}

/**
 * 通用 HTTP 请求
 */
function apiRequest(method, path, data) {
  var token = getCurrentToken();
  var header = {
    'Content-Type': 'application/json'
  };
  if (token) {
    header['Authorization'] = 'Bearer ' + token;
  }

  return new Promise(function(resolve, reject) {
    uni.request({
      url: API_BASE + path,
      method: method,
      header: header,
      data: data,
      success: function(res) {
        var body = res.data || {};
        if (res.statusCode === 401) {
          reject({ errCode: 'NOT_LOGIN', errMsg: body.msg || '未登录' });
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ errCode: body.code === 0 ? 0 : body.code, errMsg: body.msg || '', data: body.data });
        } else {
          reject({ errCode: body.code || res.statusCode, errMsg: body.msg || '请求失败' });
        }
      },
      fail: function(err) {
        reject({ errCode: 'NETWORK_ERROR', errMsg: err.errMsg || '网络错误' });
      }
    });
  });
}

/**
 * 调用微信登录获取 code
 */
function wxLogin() {
  return new Promise(function(resolve, reject) {
    uni.login({
      provider: 'weixin',
      success: function(res) {
        resolve(res.code);
      },
      fail: function(err) {
        reject(err);
      }
    });
  });
}

/**
 * 调用后端登录接口
 */
function cloudLogin(code) {
  return apiRequest('POST', '/api/user/login', { code: code, source: 'market-spy' });
}

/**
 * 执行登录（内部方法）
 */
function doLoginInternal() {
  isLogining = true;
  console.log('[登录] 开始登录流程');
  return wxLogin()
    .then(function(code) {
      console.log('[登录] uni.login 成功，code:', code);
      return cloudLogin(code);
    })
    .then(function(res) {
      console.log('[登录] 后端登录返回:', res);
      if (res.errCode === 0 && res.data && res.data.token) {
        saveToken(res.data.token);
        console.log('[登录] 登录成功，token 已保存');
        return res.data.token;
      } else {
        throw new Error(res.errMsg || '登录失败');
      }
    })
    .catch(function(err) {
      console.log('[登录] 登录失败:', err);
      throw err;
    })
    .finally(function() {
      isLogining = false;
    });
}

/**
 * 确保已登录
 * @param {boolean} forceRefresh 是否强制重新登录
 * @returns {Promise<string>} token
 */
function ensureLogin(forceRefresh) {
  forceRefresh = forceRefresh || false;

  if (isLogining) {
    return new Promise(function(resolve, reject) {
      loginCallbacks.push({ resolve: resolve, reject: reject });
    });
  }

  if (forceRefresh) {
    clearToken();
    return doLoginInternal();
  }

  var token = getLocalToken();
  if (token) {
    currentToken = token;
    return Promise.resolve(token);
  }

  return doLoginInternal();
}

/**
 * 通知等待的回调
 */
function notifyCallbacks(token, err) {
  while (loginCallbacks.length > 0) {
    var callback = loginCallbacks.shift();
    if (err) {
      callback.reject(err);
    } else {
      callback.resolve(token);
    }
  }
}

// 包装 doLoginInternal，登录完成后通知等待的回调
var originalDoLogin = doLoginInternal;
doLoginInternal = function() {
  return originalDoLogin()
    .then(function(token) {
      notifyCallbacks(token, null);
      return token;
    })
    .catch(function(err) {
      notifyCallbacks(null, err);
      throw err;
    });
};

/**
 * 包装云对象调用，确保已登录后调用
 * @param {Function} apiFunc API 调用方法
 */
function callWithLogin(apiFunc) {
  return ensureLogin()
    .then(function() {
      return apiFunc();
    })
    .catch(function(err) {
      var errMsg = err.errMsg || err.message || '';
      if (errMsg.indexOf(LOGIN_EXPIRE_CODE) > -1) {
        clearToken();
        return ensureLogin().then(function() {
          return apiFunc();
        });
      }
      throw err;
    });
}

/**
 * 获取价格记录 API 对象
 * 返回与旧 uniCloud 云对象兼容的接口
 */
function getPriceRecordObj() {
  return {
    get_list: function() {
      return apiRequest('GET', '/api/prices/list');
    },
    get_detail: function(vegetableName) {
      return apiRequest('GET', '/api/prices/detail?vegetable_name=' + encodeURIComponent(vegetableName));
    },
    add: function(params) {
      return apiRequest('POST', '/api/prices', params);
    },
    update: function(recordId, params) {
      return apiRequest('PUT', '/api/prices/' + recordId, params);
    },
    delete: function(recordId) {
      return apiRequest('DELETE', '/api/prices/' + recordId);
    }
  };
}

export default {
  ensureLogin: ensureLogin,
  callWithLogin: callWithLogin,
  getLocalOpenid: getLocalToken,
  clearOpenid: clearToken,
  getCurrentOpenid: getCurrentToken,
  getPriceRecordObj: getPriceRecordObj
};
