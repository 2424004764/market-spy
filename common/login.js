// 登录管理模块
// 按需登录 + 本地缓存

const STORAGE_KEY_OPENID = 'user_openid';
const LOGIN_EXPIRE_CODE = 'NOT_LOGIN';
const MAX_RETRY = 1;

var isLogining = false;
var loginCallbacks = [];
var currentOpenid = '';

/**
 * 获取本地缓存的 openid
 */
function getLocalOpenid() {
	try {
		return uni.getStorageSync(STORAGE_KEY_OPENID) || '';
	} catch (e) {
		return '';
	}
}

/**
 * 保存 openid 到本地
 */
function saveOpenid(openid) {
	try {
		uni.setStorageSync(STORAGE_KEY_OPENID, openid);
		currentOpenid = openid;
	} catch (e) {
		console.log('保存 openid 失败:', e);
	}
}

/**
 * 清除本地 openid
 */
function clearOpenid() {
	try {
		uni.removeStorageSync(STORAGE_KEY_OPENID);
		currentOpenid = '';
	} catch (e) {
		console.log('清除 openid 失败:', e);
	}
}

/**
 * 获取当前 openid
 */
function getCurrentOpenid() {
	if (!currentOpenid) {
		currentOpenid = getLocalOpenid();
	}
	return currentOpenid;
}

/**
 * 调用微信登录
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
 * 调用云函数登录
 */
function cloudLogin(code) {
	var userObj = uniCloud.importObject('user');
	return userObj.login(code);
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
			console.log('[登录] 云函数登录返回:', res);
			if (res.errCode === 0 && res.data && res.data.openid) {
				saveOpenid(res.data.openid);
				console.log('[登录] 登录成功，openid 已保存:', res.data.openid);
				return res.data.openid;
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
 * @returns {Promise<string>} openid
 */
function ensureLogin(forceRefresh) {
	forceRefresh = forceRefresh || false;

	// 如果正在登录，等待登录完成
	if (isLogining) {
		return new Promise(function(resolve, reject) {
			loginCallbacks.push({
				resolve: resolve,
				reject: reject
			});
		});
	}

	// 强制刷新，直接重新登录
	if (forceRefresh) {
		return doLoginInternal();
	}

	// 检查本地是否有 openid
	var openid = getLocalOpenid();
	if (openid) {
		currentOpenid = openid;
		return Promise.resolve(openid);
	}

	// 没有 openid，执行登录
	return doLoginInternal();
}

/**
 * 包装云对象调用，确保已登录后调用
 * @param {Function} cloudFunc 云函数调用方法（不需要传 openid，云对象包装器会自动附加）
 */
function callWithLogin(cloudFunc) {
	return ensureLogin()
		.then(function() {
			// 已登录，直接调用云函数（云对象包装器会自动附加 openid）
			return cloudFunc();
		})
		.catch(function(err) {
			// 检查是否是登录过期错误
			var errMsg = err.errMsg || err.message || '';
			if (errMsg.indexOf(LOGIN_EXPIRE_CODE) > -1) {
				// 清除本地缓存，重新登录后重试
				clearOpenid();
				return ensureLogin().then(function() {
					return cloudFunc();
				});
			}
			// 其他错误，直接抛出
			throw err;
		});
}

/**
 * 通知等待的回调
 */
function notifyCallbacks(openid, err) {
	while (loginCallbacks.length > 0) {
		var callback = loginCallbacks.shift();
		if (err) {
			callback.reject(err);
		} else {
			callback.resolve(openid);
		}
	}
}

// 监听登录完成，通知等待的回调
var originalDoLogin = doLoginInternal;
doLoginInternal = function() {
	return originalDoLogin()
		.then(function(openid) {
			notifyCallbacks(openid, null);
			return openid;
		})
		.catch(function(err) {
			notifyCallbacks(null, err);
			throw err;
		});
};

/**
 * 包装云对象，自动附加 openid
 * @param {string} name 云对象名称
 * @returns {object} 包装后的云对象
 */
function wrapCloudObject(name) {
	var obj = uniCloud.importObject(name);

	return new Proxy(obj, {
		get: function(target, prop) {
			if (typeof target[prop] === 'function') {
				// 返回包装后的方法
				return function() {
					var args = Array.prototype.slice.call(arguments);
					// 确保已登录，然后执行方法
					return ensureLogin().then(function(openid) {
						// 将 openid 作为第一个参数
						return target[prop].apply(target, [openid].concat(args));
					});
				};
			}
			return target[prop];
		}
	});
}

/**
 * 获取带 openid 的价格记录云对象
 */
function getPriceRecordObj() {
	return wrapCloudObject('price-record');
}

// 默认导出
export default {
	ensureLogin: ensureLogin,
	callWithLogin: callWithLogin,
	getLocalOpenid: getLocalOpenid,
	clearOpenid: clearOpenid,
	getCurrentOpenid: getCurrentOpenid,
	getPriceRecordObj: getPriceRecordObj
};
