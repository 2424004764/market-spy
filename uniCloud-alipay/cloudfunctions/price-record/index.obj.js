// 云对象：价格记录
// 教程: https://uniapp.dcloud.net.cn/uniCloud/cloud-obj
const LEGACY_UNNAMED_MARKET = '\u672a\u547d\u540d\u83dc\u5e02\u573a';

function normalizeMarketName(name) {
	if (!name || name === LEGACY_UNNAMED_MARKET) {
		return '';
	}
	return name;
}

function getRecordTime(record) {
	return record.create_time || record.record_date || record.update_time || null;
}

function normalizeCategory(category) {
	return category || '其他';
}

function normalizeVegetableName(name) {
	return (name || '').trim();
}

function escapeRegExp(text) {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildVegetableNameMatcher(db, vegetableName) {
	const normalizedName = normalizeVegetableName(vegetableName);
	return db.RegExp({
		regexp: '^\\s*' + escapeRegExp(normalizedName) + '\\s*$',
		options: ''
	});
}

function buildSummaryFromRecords(records) {
	if (!records || !records.length) {
		return null;
	}

	let vegetableId = '';
	let minPrice = Number(records[0].price) || 0;
	let maxPrice = Number(records[0].price) || 0;
	let priceSum = 0;
	let totalAmount = 0;
	let latestTime = getRecordTime(records[0]);
	let latestCategory = '其他';
	let minRecord = records[0];

	for (let i = 0; i < records.length; i++) {
		const record = records[i];
		const price = Number(record.price) || 0;
		const amount = Number(record.total_amount) || 0;
		const recordTime = getRecordTime(record);

		if (!vegetableId && record.vegetable_id) {
			vegetableId = record.vegetable_id;
		}
		if (price < minPrice) {
			minPrice = price;
			minRecord = record;
		}
		if (price > maxPrice) {
			maxPrice = price;
		}
		if (record.category) {
			latestCategory = normalizeCategory(record.category);
		}
		if (recordTime) {
			const currentLatest = latestTime ? new Date(latestTime).getTime() : 0;
			const nextLatest = new Date(recordTime).getTime();
			if (nextLatest >= currentLatest) {
				latestTime = recordTime;
			}
		}
		priceSum += price;
		totalAmount += amount;
	}

	return {
		user_id: records[0].user_id,
		vegetable_id: vegetableId,
		vegetable_name: normalizeVegetableName(records[0].vegetable_name),
		category: latestCategory,
		minPrice: minPrice,
		maxPrice: maxPrice,
		avgPrice: records.length ? priceSum / records.length : 0,
		totalAmount: totalAmount,
		latestTime: latestTime,
		marketName: minRecord ? normalizeMarketName(minRecord.market_name) : '',
		location: minRecord && minRecord.location_text ? minRecord.location_text : '',
		recordCount: records.length,
		update_time: new Date()
	};
}

function buildDetailFromRecords(records) {
	if (!records || !records.length) {
		return null;
	}

	const vegetableId = records[0].vegetable_id || '';
	let category = '其他';
	let minPrice = Number(records[0].price) || 0;
	let minPriceMarket = normalizeMarketName(records[0].market_name);
	let maxPrice = Number(records[0].price) || 0;
	let maxPriceMarket = normalizeMarketName(records[0].market_name);

	for (let i = 0; i < records.length; i++) {
		const price = Number(records[i].price) || 0;
		if (records[i].category) {
			category = normalizeCategory(records[i].category);
		}
		if (price < minPrice) {
			minPrice = price;
			minPriceMarket = normalizeMarketName(records[i].market_name);
		}
		if (price > maxPrice) {
			maxPrice = price;
			maxPriceMarket = normalizeMarketName(records[i].market_name);
		}
	}

	const marketGroups = {};
	for (let i = 0; i < records.length; i++) {
		const record = records[i];
		const marketName = normalizeMarketName(record.market_name);
		const key = marketName;

		if (!marketGroups[key]) {
			marketGroups[key] = {
				marketName: marketName,
				location: record.location_text || '',
				province: record.province || '',
				city: record.city || '',
				district: record.district || '',
				history: [],
				category: normalizeCategory(record.category)
			};
		}

		marketGroups[key].history.push({
			id: record._id,
			price: record.price,
			recordDate: record.record_date,
			createTime: record.create_time,
			updateTime: record.update_time,
			remark: record.remark || '',
			total_amount: record.total_amount || 0
		});
	}

	const resultRecords = [];
	const marketNames = Object.keys(marketGroups);
	for (let i = 0; i < marketNames.length; i++) {
		const group = marketGroups[marketNames[i]];
		const currentPrice = group.history[group.history.length - 1].price;
		resultRecords.push({
			marketName: group.marketName,
			location: group.location,
			province: group.province,
			city: group.city,
			district: group.district,
			currentPrice: currentPrice,
			history: group.history,
			minPrice: Math.min.apply(null, group.history.map(function(h) { return Number(h.price) || 0; })),
			maxPrice: Math.max.apply(null, group.history.map(function(h) { return Number(h.price) || 0; }))
		});
	}

	resultRecords.sort(function(a, b) {
		return Number(a.currentPrice) - Number(b.currentPrice);
	});

	return {
		vegetable_id: vegetableId,
		vegetable_name: normalizeVegetableName(records[0].vegetable_name),
		category: category,
		minPrice: minPrice,
		minPriceMarket: minPriceMarket,
		maxPrice: maxPrice,
		maxPriceMarket: maxPriceMarket,
		records: resultRecords,
		total: records.length
	};
}

function formatSummaryForList(summary) {
	return {
		vegetable_id: summary.vegetable_id || '',
		name: summary.vegetable_name,
		minPrice: Number(summary.minPrice) || 0,
		maxPrice: Number(summary.maxPrice) || 0,
		avgPrice: Number(summary.avgPrice) || 0,
		totalAmount: Number(summary.totalAmount) || 0,
		latestTime: summary.latestTime,
		marketName: summary.marketName || '',
		location: summary.location || '',
		category: normalizeCategory(summary.category),
		recordCount: Number(summary.recordCount) || 0
	};
}

async function loadVegetableRecords(db, userId, vegetableName) {
	const normalizedName = normalizeVegetableName(vegetableName);
	if (!normalizedName) {
		return [];
	}
	return db.collection('mp_price_records')
		.where({
			user_id: userId,
			vegetable_name: buildVegetableNameMatcher(db, normalizedName)
		})
		.orderBy('record_date', 'asc')
		.get()
		.then(function(res) {
			return res.data || [];
		});
}

async function upsertSummary(db, summary) {
	const existing = await db.collection('mp_price_summary')
		.where({
			user_id: summary.user_id,
			vegetable_name: summary.vegetable_name
		})
		.get();

	if (existing.data && existing.data.length) {
		await db.collection('mp_price_summary')
			.doc(existing.data[0]._id)
			.update(summary);
		return Object.assign({ _id: existing.data[0]._id }, summary);
	}

	const addRes = await db.collection('mp_price_summary').add(summary);
	return Object.assign({ _id: addRes.id }, summary);
}

async function removeSummary(db, userId, vegetableName) {
	const normalizedName = normalizeVegetableName(vegetableName);
	if (!normalizedName) {
		return;
	}
	const existing = await db.collection('mp_price_summary')
		.where({
			user_id: userId,
			vegetable_name: normalizedName
		})
		.get();
	if (existing.data && existing.data.length) {
		await db.collection('mp_price_summary').doc(existing.data[0]._id).remove();
	}
}

async function syncVegetableCategory(db, userId, vegetableName, category) {
	const normalizedName = normalizeVegetableName(vegetableName);
	if (!normalizedName) {
		return;
	}
	const records = await loadVegetableRecords(db, userId, normalizedName);
	for (let i = 0; i < records.length; i++) {
		const nextName = normalizeVegetableName(records[i].vegetable_name);
		const nextCategory = normalizeCategory(records[i].category);
		if (nextName === records[i].vegetable_name && nextCategory === normalizeCategory(category)) {
			continue;
		}
		await db.collection('mp_price_records')
			.doc(records[i]._id)
			.update({
				vegetable_name: normalizedName,
				category: normalizeCategory(category),
				update_time: new Date()
			});
	}
}

async function refreshVegetableData(db, userId, vegetableName) {
	const records = await loadVegetableRecords(db, userId, vegetableName);
	if (!records.length) {
		await removeSummary(db, userId, vegetableName);
		return {
			summary: null,
			detail: null
		};
	}

	const summary = buildSummaryFromRecords(records);
	const savedSummary = await upsertSummary(db, summary);
	return {
		summary: formatSummaryForList(savedSummary),
		detail: buildDetailFromRecords(records)
	};
}

async function rebuildAllSummariesForUser(db, userId) {
	const res = await db.collection('mp_price_records')
		.where({ user_id: userId })
		.orderBy('record_date', 'asc')
		.get();
	const records = res.data || [];
	const grouped = {};

	for (let i = 0; i < records.length; i++) {
		const record = records[i];
		const name = normalizeVegetableName(record.vegetable_name);
		if (!name) {
			continue;
		}
		if (!grouped[name]) {
			grouped[name] = [];
		}
		grouped[name].push(record);
	}

	const list = [];
	const names = Object.keys(grouped);
	for (let i = 0; i < names.length; i++) {
		const summary = buildSummaryFromRecords(grouped[names[i]]);
		if (!summary) {
			continue;
		}
		await upsertSummary(db, summary);
		list.push(formatSummaryForList(summary));
	}

	list.sort(function(a, b) {
		return new Date(b.latestTime).getTime() - new Date(a.latestTime).getTime();
	});
	return list;
}

async function getUserTotalStats(db, userId) {
	const $ = db.command.aggregate;
	const res = await db.collection('mp_price_records')
		.aggregate()
		.match({
			user_id: userId
		})
		.group({
			_id: null,
			totalAmount: $.sum('$total_amount'),
			totalCount: $.sum(1)
		})
		.end();
	
	const stats = res.data && res.data.length > 0 ? res.data[0] : { totalAmount: 0, totalCount: 0 };
	
	return {
		totalAmount: Number(stats.totalAmount) || 0,
		totalCount: Number(stats.totalCount) || 0
	};
}

module.exports = {
	_before: function() {
		const params = this.getParams();
		const clientInfo = this.getClientInfo();

		this.userId = params && params[0] ? params[0] : null;
		if (!this.userId) {
			this.userId = clientInfo.userId || clientInfo.uid || clientInfo.openid;
		}

		if (!this.userId) {
			throw new Error('NOT_LOGIN');
		}
	},

	/**
	 * 获取菜价列表（按菜名分组）
	 * @returns {object} { errCode, data }
	 */
	async get_list() {
		const db = uniCloud.database();
		let listRes = await db.collection('mp_price_summary')
			.where({ user_id: this.userId })
			.orderBy('latestTime', 'desc')
			.get();

		let list = (listRes.data || []).map(function(item) {
			return formatSummaryForList(item);
		});

		if (!list.length) {
			list = await rebuildAllSummariesForUser(db, this.userId);
			listRes = { data: list };
		}

		const stats = await getUserTotalStats(db, this.userId);

		return {
			errCode: 0,
			data: {
				list: list,
				total: list.length,
				stats: stats
			}
		};
	},

	/**
	 * 获取某个菜品的详细价格记录
	 * @param {string} openid 用户openid（包装器自动传入）
	 * @param {string} vegetable_name 菜品名称
	 * @returns {object} { errCode, data }
	 */
	async get_detail(openid, vegetable_name) {
		const normalizedVegetableName = normalizeVegetableName(vegetable_name);
		if (!normalizedVegetableName) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '缺少菜品名称'
			};
		}

		const db = uniCloud.database();
		const records = await loadVegetableRecords(db, this.userId, normalizedVegetableName);
		if (!records.length) {
			return {
				errCode: 'NOT_FOUND',
				errMsg: '暂无记录'
			};
		}

		return {
			errCode: 0,
			data: buildDetailFromRecords(records)
		};
	},

	/**
	 * 添加价格记录
	 * @param {string} openid 用户openid（包装器自动传入）
	 * @param {object} params 表单参数
	 * @returns {object} { errCode, data }
	 */
	async add(openid, params) {
		if (!params || !normalizeVegetableName(params.vegetable_name) || !params.price) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '缺少必要参数'
			};
		}

		if (Number(params.price) <= 0) {
			return {
				errCode: 'PARAM_ERROR',
				errMsg: '价格必须大于0'
			};
		}

		const db = uniCloud.database();
		const now = new Date();
		const category = normalizeCategory(params.category);
		const vegetableName = normalizeVegetableName(params.vegetable_name);
		const addRes = await db.collection('mp_price_records')
			.add({
				user_id: this.userId,
				vegetable_id: params.vegetable_id || '',
				vegetable_name: vegetableName,
				category: category,
				price: Number(params.price),
				market_name: normalizeMarketName(params.market_name),
				province: params.province || '',
				city: params.city || '',
				district: params.district || '',
				location_text: params.location_text || '',
				total_amount: params.total_amount !== undefined && params.total_amount !== null && params.total_amount !== '' ? Number(params.total_amount) : null,
				remark: params.remark || '',
				record_date: now,
				create_time: now,
				update_time: now
			});

		await syncVegetableCategory(db, this.userId, vegetableName, category);
		const refreshed = await refreshVegetableData(db, this.userId, vegetableName);
		const totalStats = await getUserTotalStats(db, this.userId);

		return {
			errCode: 0,
			errMsg: '添加成功',
			data: {
				id: addRes.id,
				summary: refreshed.summary,
				detail: refreshed.detail,
				totalStats: totalStats,
				record: {
					id: addRes.id,
					vegetable_name: vegetableName,
					category: category,
					price: Number(params.price),
					market_name: normalizeMarketName(params.market_name),
					province: params.province || '',
					city: params.city || '',
					district: params.district || '',
					location_text: params.location_text || '',
					total_amount: params.total_amount !== undefined && params.total_amount !== null && params.total_amount !== '' ? Number(params.total_amount) : null,
					remark: params.remark || '',
					record_date: now,
					create_time: now,
					update_time: now
				}
			}
		};
	},

	/**
	 * 更新价格记录
	 * @param {string} openid 用户openid（包装器自动传入）
	 * @param {string} record_id 记录ID
	 * @param {object} params 更新参数
	 * @returns {object} { errCode, errMsg }
	 */
	async update(openid, record_id, params) {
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

		const existing = res.data[0];
		const vegetableName = normalizeVegetableName(existing.vegetable_name);
		const updateData = {
			update_time: new Date()
		};

		let nextCategory = normalizeCategory(existing.category);
		if (params.category !== undefined) {
			nextCategory = normalizeCategory(params.category);
			updateData.category = nextCategory;
		}
		if (params.price !== undefined) updateData.price = Number(params.price);
		if (params.market_name !== undefined) updateData.market_name = normalizeMarketName(params.market_name);
		if (params.province !== undefined) updateData.province = params.province;
		if (params.city !== undefined) updateData.city = params.city;
		if (params.district !== undefined) updateData.district = params.district;
		if (params.location_text !== undefined) updateData.location_text = params.location_text;
		if (params.total_amount !== undefined) updateData.total_amount = params.total_amount === null || params.total_amount === '' ? null : Number(params.total_amount);
		if (params.remark !== undefined) updateData.remark = params.remark;

		await db.collection('mp_price_records')
			.doc(record_id)
			.update(updateData);

		await syncVegetableCategory(db, this.userId, vegetableName, nextCategory);
		const refreshed = await refreshVegetableData(db, this.userId, vegetableName);

		return {
			errCode: 0,
			errMsg: '更新成功',
			data: {
				summary: refreshed.summary,
				detail: refreshed.detail,
				record: {
					id: record_id,
					vegetable_name: vegetableName,
					category: nextCategory,
					price: params.price !== undefined ? Number(params.price) : Number(existing.price) || 0,
					market_name: params.market_name !== undefined ? normalizeMarketName(params.market_name) : normalizeMarketName(existing.market_name),
					province: params.province !== undefined ? params.province : (existing.province || ''),
					city: params.city !== undefined ? params.city : (existing.city || ''),
					district: params.district !== undefined ? params.district : (existing.district || ''),
					location_text: params.location_text !== undefined ? params.location_text : (existing.location_text || ''),
					total_amount: params.total_amount !== undefined ? (params.total_amount === null || params.total_amount === '' ? null : Number(params.total_amount)) : (existing.total_amount || 0),
					remark: params.remark !== undefined ? params.remark : (existing.remark || ''),
					record_date: existing.record_date,
					create_time: existing.create_time,
					update_time: updateData.update_time
				}
			}
		};
	},

	/**
	 * 删除价格记录
	 * @param {string} openid 用户openid（包装器自动传入）
	 * @param {string} record_id 记录ID
	 * @returns {object} { errCode, errMsg }
	 */
	async delete(openid, record_id) {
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

		const vegetableName = normalizeVegetableName(res.data[0].vegetable_name);
		await db.collection('mp_price_records')
			.doc(record_id)
			.remove();
		const refreshed = await refreshVegetableData(db, this.userId, vegetableName);

		return {
			errCode: 0,
			errMsg: '删除成功',
			data: {
				summary: refreshed.summary,
				detail: refreshed.detail
			}
		};
	}
};
