// 云对象：价格记录
// 教程: https://uniapp.dcloud.net.cn/uniCloud/cloud-obj
module.exports = {
	_before: function() {
		// 获取用户ID，uni-id会自动处理登录
		this.userId = this.getClientInfo().userId;
	},

	/**
	 * 获取菜价列表（按菜名分组，显示最低价）
	 * @returns {object} { errCode, errMsg, data }
	 */
	async get_list() {
		const db = uniCloud.database();

		// 获取用户所有价格记录
		const res = await db.collection('mp_price_records')
			.where({ user_id: this.userId })
			.get();

		const records = res.data || [];
		const grouped = {};

		// 按菜名分组，找出最低价
		for (let i = 0; i < records.length; i++) {
			const r = records[i];
			const name = r.vegetable_name;
			if (!grouped[name]) {
				grouped[name] = {
					vegetable_id: r.vegetable_id,
					name: name,
					minPrice: r.price,
					records: []
				};
			}
			grouped[name].records.push(r);
			if (r.price < grouped[name].minPrice) {
				grouped[name].minPrice = r.price;
			}
		}

		// 转换为数组
		const list = [];
		const keys = Object.keys(grouped);

		for (let i = 0; i < keys.length; i++) {
			const item = grouped[keys[i]];
			let minRecord = null;

			for (let j = 0; j < item.records.length; j++) {
				if (item.records[j].price === item.minPrice) {
					minRecord = item.records[j];
					break;
				}
			}

			list.push({
				vegetable_id: item.vegetable_id,
				name: item.name,
				minPrice: item.minPrice,
				marketName: minRecord ? minRecord.market_name : '',
				location: minRecord && minRecord.location_text ? minRecord.location_text : '',
				recordCount: item.records.length
			});
		}

		return {
			errCode: 0,
			data: {
				list: list,
				total: list.length
			}
		};
	},

	/**
	 * 获取某个菜品的详细价格记录
	 * @param {string} vegetable_id 菜品ID
	 * @returns {object} { errCode, errMsg, data }
	 */
	async get_detail(vegetable_id) {
		if (!vegetable_id) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '缺少菜品ID'
			};
		}

		const db = uniCloud.database();
		const res = await db.collection('mp_price_records')
			.where({
				user_id: this.userId,
				vegetable_id: vegetable_id
			})
			.orderBy('record_date', 'asc')
			.get();

		if (!res.data || res.data.length === 0) {
			return {
				errCode: 'NOT_FOUND',
				errMsg: '暂无记录'
			};
		}

		const records = res.data;
		let minPrice = records[0].price;
		let minPriceMarket = records[0].market_name;

		// 找出最低价和对应的菜市场
		for (let i = 1; i < records.length; i++) {
			if (records[i].price < minPrice) {
				minPrice = records[i].price;
				minPriceMarket = records[i].market_name;
			}
		}

		// 按菜市场分组，保留所有历史记录
		const marketGroups = {};
		for (let i = 0; i < records.length; i++) {
			const r = records[i];
			const key = r.market_name;
			if (!marketGroups[key]) {
				marketGroups[key] = {
					marketName: r.market_name,
					location: r.location_text,
					province: r.province,
					city: r.city,
					district: r.district,
					history: []
				};
			}
			marketGroups[key].history.push({
				id: r._id,
				price: r.price,
				recordDate: r.record_date,
				createTime: r.create_time,
				updateTime: r.update_time
			});
		}

		// 转换为数组并计算当前价格（最新的）
		const resultRecords = [];
		const marketNames = Object.keys(marketGroups);

		for (let i = 0; i < marketNames.length; i++) {
			const group = marketGroups[marketNames[i]];
			// 当前价格是最新的一条记录
			const currentPrice = group.history[group.history.length - 1].price;

			resultRecords.push({
				marketName: group.marketName,
				location: group.location,
				province: group.province,
				city: group.city,
				district: group.district,
				currentPrice: currentPrice,
				history: group.history,
				minPrice: Math.min(...group.history.map(h => h.price)),
				maxPrice: Math.max(...group.history.map(h => h.price))
			});
		}

		// 按当前价格排序
		resultRecords.sort((a, b) => a.currentPrice - b.currentPrice);

		return {
			errCode: 0,
			data: {
				vegetable_id: vegetable_id,
				vegetable_name: records[0].vegetable_name,
				minPrice: minPrice,
				minPriceMarket: minPriceMarket,
				records: resultRecords,
				total: records.length
			}
		};
	},

	/**
	 * 添加价格记录（每次都新增，保留历史）
	 * @param {object} params { vegetable_name, price, market_name, province, city, district, location_text }
	 * @returns {object} { errCode, errMsg, data }
	 */
	async add(params) {
		if (!params || !params.vegetable_name || !params.price || !params.market_name) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '缺少必要参数'
			};
		}

		if (params.price <= 0) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '价格必须大于0'
			};
		}

		const db = uniCloud.database();
		const now = new Date();

		// 获取或创建菜品
		let vegetableId = params.vegetable_id;
		if (!vegetableId) {
			const vegRes = await db.collection('mp_vegetables')
				.where({
					user_id: this.userId,
					name: params.vegetable_name
				})
				.get();

			if (vegRes.data && vegRes.data.length > 0) {
				vegetableId = vegRes.data[0]._id;
			} else {
				const newVegRes = await db.collection('mp_vegetables')
					.add({
						user_id: this.userId,
						name: params.vegetable_name,
						is_custom: true,
						category: '其他',
						create_time: now,
						update_time: now
					});
				vegetableId = newVegRes.id;
			}
		}

		// 直接新增价格记录（不检查是否已存在，保留历史）
		const addRes = await db.collection('mp_price_records')
			.add({
				user_id: this.userId,
				vegetable_id: vegetableId,
				vegetable_name: params.vegetable_name,
				price: params.price,
				market_name: params.market_name,
				province: params.province || '',
				city: params.city || '',
				district: params.district || '',
				location_text: params.location_text || '',
				record_date: now,
				create_time: now,
				update_time: now
			});

		return {
			errCode: 0,
			errMsg: '添加成功',
			data: {
				id: addRes.id
			}
		};
	},

	/**
	 * 更新价格记录
	 * @param {string} record_id 记录ID
	 * @param {object} params { price, market_name, province, city, district, location_text }
	 * @returns {object} { errCode, errMsg, data }
	 */
	async update(record_id, params) {
		if (!record_id) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '缺少记录ID'
			};
		}

		const db = uniCloud.database();

		// 验证记录属于当前用户
		const res = await db.collection('mp_price_records')
			.where({
				_id: record_id,
				user_id: this.userId
			})
			.get();

		if (!res.data || res.data.length === 0) {
			return {
				errCode: 'NOT_FOUND',
				errMsg: '记录不存在'
			};
		}

		// 构建更新数据
		const updateData = {
			update_time: new Date()
		};

		if (params.price !== undefined) updateData.price = params.price;
		if (params.market_name !== undefined) updateData.market_name = params.market_name;
		if (params.province !== undefined) updateData.province = params.province;
		if (params.city !== undefined) updateData.city = params.city;
		if (params.district !== undefined) updateData.district = params.district;
		if (params.location_text !== undefined) updateData.location_text = params.location_text;

		await db.collection('mp_price_records')
			.doc(record_id)
			.update(updateData);

		return {
			errCode: 0,
			errMsg: '更新成功'
		};
	},

	/**
	 * 删除价格记录
	 * @param {string} record_id 记录ID
	 * @returns {object} { errCode, errMsg, data }
	 */
	async delete(record_id) {
		if (!record_id) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '缺少记录ID'
			};
		}

		const db = uniCloud.database();

		// 验证记录属于当前用户
		const res = await db.collection('mp_price_records')
			.where({
				_id: record_id,
				user_id: this.userId
			})
			.get();

		if (!res.data || res.data.length === 0) {
			return {
				errCode: 'NOT_FOUND',
				errMsg: '记录不存在'
			};
		}

		await db.collection('mp_price_records')
			.doc(record_id)
			.remove();

		return {
			errCode: 0,
			errMsg: '删除成功'
		};
	},

	/**
	 * 分享价格记录（生成分享数据）
	 * @param {string} record_id 记录ID
	 * @returns {object} { errCode, errMsg, data }
	 */
	async share(record_id) {
		if (!record_id) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '缺少记录ID'
			};
		}

		const db = uniCloud.database();
		const res = await db.collection('mp_price_records')
			.where({
				_id: record_id,
				user_id: this.userId
			})
			.get();

		if (!res.data || res.data.length === 0) {
			return {
				errCode: 'NOT_FOUND',
				errMsg: '记录不存在'
			};
		}

		const record = res.data[0];

		// 保存到分享表
		const shareRes = await db.collection('mp_shared_prices')
			.add({
				from_user_id: this.userId,
				vegetable_id: record.vegetable_id,
				vegetable_name: record.vegetable_name,
				price: record.price,
				market_name: record.market_name,
				province: record.province,
				city: record.city,
				district: record.district,
				location_text: record.location_text,
				create_time: new Date()
			});

		return {
			errCode: 0,
			errMsg: '分享成功',
			data: {
				share_id: shareRes.id,
				shareData: record
			}
		};
	},

	/**
	 * 复制分享的记录到自己的记录
	 * @param {string} share_id 分享ID
	 * @returns {object} { errCode, errMsg, data }
	 */
	async copy(share_id) {
		if (!share_id) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '缺少分享ID'
			};
		}

		const db = uniCloud.database();
		const now = new Date();

		// 获取分享记录
		const shareRes = await db.collection('mp_shared_prices')
			.doc(share_id)
			.get();

		if (!shareRes.data || shareRes.data.length === 0) {
			return {
				errCode: 'NOT_FOUND',
				errMsg: '分享记录不存在'
			};
		}

		const shareData = shareRes.data;

		// 检查是否已有相同菜名+菜市场的记录
		const existRes = await db.collection('mp_price_records')
			.where({
				user_id: this.userId,
				vegetable_name: shareData.vegetable_name,
				market_name: shareData.market_name
			})
			.get();

		if (existRes.data && existRes.data.length > 0) {
			return {
				errCode: 'ALREADY_EXISTS',
				errMsg: '您已有该菜在' + shareData.market_name + '的记录',
				data: {
					existing: existRes.data[0]
				}
			};
		}

		// 获取或创建菜品
		let vegetableId = shareData.vegetable_id;
		if (!vegetableId) {
			const vegRes = await db.collection('mp_vegetables')
				.where({
					user_id: this.userId,
					name: shareData.vegetable_name
				})
				.get();

			if (vegRes.data && vegRes.data.length > 0) {
				vegetableId = vegRes.data[0]._id;
			} else {
				const newVegRes = await db.collection('mp_vegetables')
					.add({
						user_id: this.userId,
						name: shareData.vegetable_name,
						is_custom: true,
						category: '其他',
						create_time: now,
						update_time: now
					});
				vegetableId = newVegRes.id;
			}
		}

		// 复制记录
		const addRes = await db.collection('mp_price_records')
			.add({
				user_id: this.userId,
				vegetable_id: vegetableId,
				vegetable_name: shareData.vegetable_name,
				price: shareData.price,
				market_name: shareData.market_name,
				province: shareData.province || '',
				city: shareData.city || '',
				district: shareData.district || '',
				location_text: shareData.location_text || '',
				record_date: now,
				create_time: now,
				update_time: now
			});

		return {
			errCode: 0,
			errMsg: '复制成功',
			data: {
				id: addRes.id
			}
		};
	}
};
