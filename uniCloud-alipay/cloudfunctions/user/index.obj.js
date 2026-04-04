// 云对象：用户管理
// 处理用户登录、信息获取等
'use strict';

module.exports = {
	/**
	 * 登录：用微信code换取openid
	 * @param {string} code 微信登录code
	 * @returns {object} { errCode, errMsg, data }
	 */
	async login(code) {
		if (!code) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '缺少code参数'
			};
		}

		try {
			const createConfig = require('uni-config-center')
			const shareConfig = createConfig({ // 获取配置实例
				pluginId: 'weixin' ,// common/uni-config-center下的插件配置目录名，
				env: 'dev'
			})
			// 调用微信接口换取openid
			const res = await uniCloud.httpclient.request('https://api.weixin.qq.com/sns/jscode2session', {
				method: 'GET',
				data: {
					appid: shareConfig.config('appId'),
					secret: shareConfig.config('appSecret'),
					js_code: code,
					grant_type: 'authorization_code'
				},
				dataType: 'json'
			});

			const data = res.data;
			if (data.errcode) {
				console.log('微信接口错误:', data);
				return {
					errCode: 'WX_API_ERROR',
					errMsg: data.errmsg || '微信接口返回错误'
				};
			}

			// 检查用户是否已存在
			const db = uniCloud.database();
			const userRes = await db.collection('uni-id-users')
				.where({ openid: data.openid })
				.get();

			if (userRes.data && userRes.data.length > 0) {
				// 用户已存在，更新登录时间
				await db.collection('uni-id-users')
					.doc(userRes.data[0]._id)
					.update({
						last_login_date: new Date()
					});
			} else {
				// 新用户，创建记录
				await db.collection('uni-id-users')
					.add({
						openid: data.openid,
						nickname: '买菜小达人',
						avatar: '',
						create_date: new Date(),
						last_login_date: new Date()
					});
			}

			return {
				errCode: 0,
				errMsg: '登录成功',
				data: {
					openid: data.openid
				}
			};
		} catch (e) {
			console.log('登录异常:', e);
			return {
				errCode: 'LOGIN_ERROR',
				errMsg: e.message || '登录失败'
			};
		}
	},

	/**
	 * 获取当前用户信息
	 * @returns {object} { errCode, errMsg, data }
	 */
	async getInfo() {
		const clientInfo = this.getClientInfo();
		const openid = clientInfo.userId || clientInfo.uid || clientInfo.openid;

		if (!openid) {
			return {
				errCode: 'NOT_LOGIN',
				errMsg: '未登录'
			};
		}

		try {
			const db = uniCloud.database();
			const res = await db.collection('uni-id-users')
				.where({ openid: openid })
				.get();

			if (!res.data || res.data.length === 0) {
				return {
					errCode: 'USER_NOT_FOUND',
					errMsg: '用户不存在'
				};
			}

			return {
				errCode: 0,
				errMsg: '获取成功',
				data: res.data[0]
			};
		} catch (e) {
			console.log('获取用户信息异常:', e);
			return {
				errCode: 'GET_INFO_ERROR',
				errMsg: e.message || '获取失败'
			};
		}
	}
};
