<template>
	<view class="container">
		<!-- 加载状态 -->
		<view v-if="loading" class="loading">
			<text>加载中...</text>
		</view>

		<!-- 详情内容 -->
		<view v-else-if="detail" class="detail">
			<!-- 菜品信息 -->
			<view class="header">
				<text class="vegetable-name">{{ detail.vegetable_name }}</text>
				<view class="min-price-card">
					<view class="min-info">
						<text class="label">最低价</text>
						<text v-if="detail.minPriceMarket" class="market">{{ detail.minPriceMarket }}</text>
					</view>
					<text class="price">¥{{ formatPrice(detail.minPrice) }}</text>
				</view>
			</view>

			<!-- 菜市场筛选 -->
			<view class="filter-section">
				<scroll-view class="filter-tabs" scroll-x>
					<view
						class="filter-tab"
						:class="{ active: selectedMarket === '全部' }"
						@click="selectMarket('全部')"
					>
						全部
					</view>
					<view
						v-for="record in detail.records"
						:key="record.marketName"
						class="filter-tab"
						:class="{ active: selectedMarket === record.marketName }"
						@click="selectMarket(record.marketName)"
					>
						{{ record.marketName }}
					</view>
				</scroll-view>
			</view>

			<!-- 价格趋势图 -->
			<view class="chart-section">
				<view class="chart-header">
					<text class="chart-title">价格趋势</text>
					<text class="chart-subtitle">{{ chartSubtitle }}</text>
				</view>
				<view class="css-chart">
					<!-- Y轴标签 -->
					<view class="chart-y-axis">
						<view v-for="i in 5" :key="i" class="y-label" :style="{ bottom: ((i-1) * 25 + 10) + '%' }">
							{{ (chartMaxPrice - (chartPriceRange / 4) * (i - 1)).toFixed(2) }}
						</view>
					</view>
					<!-- 背景线 -->
					<view class="chart-lines">
						<view v-for="i in 5" :key="i" class="chart-line" :style="{ bottom: ((i-1) * 25 + 10) + '%' }"></view>
					</view>
					<!-- 连接线 -->
					<view class="chart-lines-container">
						<view
							v-for="(point, index) in chartData"
							:key="'line-' + index"
							v-if="index < chartData.length - 1"
							class="chart-line-segment"
							:style="getSegmentStyle(index)"
						>
							<view style="position:absolute; top:-20rpx; left:0; font-size:16rpx; color:red;">
								{{ index }}:{{ getSegmentStyle(index) }}
							</view>
						</view>
					</view>
					<!-- 数据点 -->
					<view class="chart-points">
						<view
							v-for="(point, index) in chartData"
							:key="index"
							class="chart-point"
							:style="{ left: (index / Math.max(chartData.length - 1, 1)) * 90 + 5 + '%', bottom: ((Number(point.price) - chartMinPrice) / chartPriceRange * 80 + 10) + '%' }"
						>
							<view class="point-dot"></view>
							<view class="point-label">{{ Number(point.price).toFixed(2) }}</view>
							<view v-if="index % Math.ceil(chartData.length / 6) === 0 || index === chartData.length - 1" class="point-date">
								{{ formatChartDate(point.date) }}
							</view>
						</view>
					</view>
				</view>
			</view>

			<!-- 价格记录列表 -->
			<view class="records-section">
				<text class="section-title">价格记录（{{ filteredRecords.length }}条）</text>

				<view class="record-list">
					<view
						v-for="record in filteredRecords"
						:key="record.id"
						class="record-item"
						:class="{ 'min-price': record.price === detail.minPrice }"
					>
						<view class="record-header">
							<text class="market-name">{{ record.marketName }}</text>
							<view class="tags">
								<text v-if="record.price === detail.minPrice" class="min-tag">最低</text>
								<text v-if="record.isLatest" class="latest-tag">最新</text>
							</view>
						</view>
						<view class="record-body">
							<text class="price">¥{{ formatPrice(record.price) }}</text>
							<text v-if="record.location" class="location">{{ record.location }}</text>
						</view>
						<view class="record-footer">
							<text class="date">{{ formatDetailDate(record.recordDate) }}</text>
							<view class="actions">
								<button class="edit-btn" @click="editRecord(record)">编辑</button>
								<button class="delete-btn" @click="deleteRecord(record)">删除</button>
							</view>
						</view>
					</view>
				</view>
			</view>

			<!-- 底部操作按钮 -->
			<view class="bottom-actions">
				<button class="action-btn add-price-btn" @click="showAddPriceModal">
					<text>+ 添加价格</text>
				</button>
				<button class="action-btn share-btn" open-type="share">
					<text>分享给好友</text>
				</button>
			</view>
		</view>

		<!-- 空状态 -->
		<view v-else class="empty">
			<text>暂无记录</text>
		</view>

		<!-- 添加价格弹窗 -->
		<view v-if="showAddModal" class="modal-mask" @click="closeAddModal" @touchmove.stop>
			<view class="modal-content" @click.stop>
				<view class="modal-header">
					<text class="modal-title">添加价格</text>
					<text class="modal-close" @click="closeAddModal">关闭</text>
				</view>

				<scroll-view class="edit-form-scroll" scroll-y>
					<view class="edit-form">
						<view class="form-item">
							<text class="form-label">菜名</text>
							<input v-model="addData.vegetable_name" disabled class="form-input disabled" />
						</view>
						<view class="form-item">
							<text class="form-label">价格（元）</text>
							<input v-model="addData.price" type="digit" class="form-input" placeholder="请输入价格" :adjust-position="true" />
						</view>
						<view class="form-item">
							<text class="form-label">菜市场/超市</text>
							<view class="input-with-btn">
								<input
									v-model="addData.market_name"
									placeholder="请输入菜市场名称"
									class="form-input market-input"
									placeholder-class="input-placeholder"
									:adjust-position="true"
								/>
								<button class="select-btn" @click="showMarketPicker = true">选择</button>
							</view>
						</view>
						<view class="form-item">
							<text class="form-label">位置（可选）</text>
							<picker mode="region" :value="addRegionValue" @change="onAddRegionChange">
								<view class="input-wrapper">
									<text v-if="addLocationText" class="form-input">{{ addLocationText }}</text>
									<text v-else class="input-placeholder">选择省市区</text>
									<text class="arrow">›</text>
								</view>
							</picker>
						</view>
						<button class="submit-btn" @click="confirmAdd">确认添加</button>
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 添加价格时的菜市场选择弹窗（移到外层） -->
		<view v-if="showMarketPicker && showAddModal" class="picker-overlay-fixed" @click="showMarketPicker = false" @touchmove.stop>
			<view class="picker-content" @click.stop>
				<view class="picker-header">
					<text class="picker-title">选择菜市场/超市</text>
					<text class="picker-close" @click="showMarketPicker = false">关闭</text>
				</view>
				<scroll-view class="vegetable-list" scroll-y>
					<view v-if="marketList.length === 0" class="empty-market">
						暂无历史记录，请直接输入
					</view>
					<view
						v-for="market in marketList"
						:key="market"
						class="vegetable-item"
						@click="selectAddMarket(market)"
					>
						{{ market }}
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 编辑弹窗 -->
		<view v-if="showEditModal" class="modal-mask" @click="closeEditModal" @touchmove.stop>
			<view class="modal-content" @click.stop>
				<view class="modal-header">
					<text class="modal-title">编辑记录</text>
					<text class="modal-close" @click="closeEditModal">关闭</text>
				</view>

				<scroll-view class="edit-form-scroll" scroll-y>
					<view class="edit-form">
						<view class="form-item">
							<text class="form-label">价格（元）</text>
							<input v-model="editData.price" type="digit" class="form-input" placeholder="请输入价格" :adjust-position="true" />
						</view>
						<view class="form-item">
							<text class="form-label">菜市场/超市</text>
							<view class="input-with-btn">
								<input
									v-model="editData.market_name"
									placeholder="请输入菜市场名称"
									class="form-input market-input"
									placeholder-class="input-placeholder"
									:adjust-position="true"
								/>
								<button class="select-btn" @click="showEditMarketPicker = true">选择</button>
							</view>
						</view>
						<button class="submit-btn" @click="confirmEdit">确认修改</button>
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 编辑时的菜市场选择弹窗（移到外层） -->
		<view v-if="showEditMarketPicker && showEditModal" class="picker-overlay-fixed" @click="showEditMarketPicker = false" @touchmove.stop>
			<view class="picker-content" @click.stop>
				<view class="picker-header">
					<text class="picker-title">选择菜市场/超市</text>
					<text class="picker-close" @click="showEditMarketPicker = false">关闭</text>
				</view>
				<scroll-view class="vegetable-list" scroll-y>
					<view v-if="marketList.length === 0" class="empty-market">
						暂无历史记录
					</view>
					<view
						v-for="market in marketList"
						:key="market"
						class="vegetable-item"
						@click="selectEditMarket(market)"
					>
						{{ market }}
					</view>
				</scroll-view>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	data: function() {
		return {
			vegetableId: '',
			vegetableName: '',
			detail: null,
			loading: false,
			showEditModal: false,
			showAddModal: false,
			showMarketPicker: false,
			showEditMarketPicker: false,
			selectedMarket: '全部',
			editData: {
				id: '',
				price: '',
				market_name: ''
			},
			addData: {
				vegetable_id: '',
				vegetable_name: '',
				price: '',
				market_name: '',
				province: '',
				city: '',
				district: '',
				location_text: ''
			},
			addRegionValue: [],
			marketList: [],
			priceRecordObj: null
		}
	},
	computed: {
		filteredRecords: function() {
			var self = this;
			if (!self.detail || !self.detail.records) {
				return [];
			}

			// 收集菜市场列表
			self.marketList = self.detail.records.map(function(r) { return r.marketName; });

			// 展开所有市场的历史记录为单一列表
			var allRecords = [];
			var records = self.detail.records;

			for (var i = 0; i < records.length; i++) {
				var marketRecord = records[i];
				var history = marketRecord.history || [];

				for (var j = 0; j < history.length; j++) {
					var item = history[j];
					allRecords.push({
						id: item.id,
						marketName: marketRecord.marketName,
						location: marketRecord.location,
						price: item.price,
						recordDate: item.recordDate,
						isLatest: j === history.length - 1
					});
				}
			}

			// 按时间倒序排序
			allRecords.sort(function(a, b) {
				return new Date(b.recordDate) - new Date(a.recordDate);
			});

			// 根据选中的市场筛选
			if (self.selectedMarket === '全部') {
				return allRecords;
			}

			var filtered = [];
			for (var k = 0; k < allRecords.length; k++) {
				if (allRecords[k].marketName === self.selectedMarket) {
					filtered.push(allRecords[k]);
				}
			}
			return filtered;
		},
		chartData: function() {
			var self = this;
			if (!self.detail || !self.detail.records) {
				return [];
			}

			// 如果选择全部，显示所有市场的价格点（按天聚合取最高价）
			if (self.selectedMarket === '全部') {
				var allPoints = [];
				var records = self.detail.records;
				var dailyMap = {}; // 按日期分组

				for (var i = 0; i < records.length; i++) {
					var history = records[i].history || [];
					for (var j = 0; j < history.length; j++) {
						var item = history[j];
						var dateKey = new Date(item.recordDate).toDateString(); // 用日期作为key

						if (!dailyMap[dateKey]) {
							dailyMap[dateKey] = {
								price: item.price,
								date: new Date(item.recordDate).getTime(),
								marketName: records[i].marketName
							};
						} else {
							// 取当天最高价
							if (Number(item.price) > Number(dailyMap[dateKey].price)) {
								dailyMap[dateKey].price = item.price;
								dailyMap[dateKey].marketName = records[i].marketName;
							}
						}
					}
				}

				// 转为数组并按时间排序
				var sortedKeys = Object.keys(dailyMap).sort(function(a, b) {
					return new Date(a) - new Date(b);
				});

				for (var k = 0; k < sortedKeys.length; k++) {
					allPoints.push(dailyMap[sortedKeys[k]]);
				}
				return allPoints;
			} else {
				// 选择具体市场，显示该市场的价格趋势（按天聚合取最高价）
				var marketRecord = null;
				for (var i = 0; i < self.detail.records.length; i++) {
					if (self.detail.records[i].marketName === self.selectedMarket) {
						marketRecord = self.detail.records[i];
						break;
					}
				}
				if (!marketRecord) return [];

				var dailyMap = {};
				var history = marketRecord.history || [];
				for (var j = 0; j < history.length; j++) {
					var item = history[j];
					var dateKey = new Date(item.recordDate).toDateString();

					if (!dailyMap[dateKey]) {
						dailyMap[dateKey] = {
							price: item.price,
							date: new Date(item.recordDate).getTime(),
							marketName: marketRecord.marketName
						};
					} else {
						if (Number(item.price) > Number(dailyMap[dateKey].price)) {
							dailyMap[dateKey].price = item.price;
						}
					}
				}

				var sortedKeys = Object.keys(dailyMap).sort(function(a, b) {
					return new Date(a) - new Date(b);
				});

				var points = [];
				for (var k = 0; k < sortedKeys.length; k++) {
					points.push(dailyMap[sortedKeys[k]]);
				}
				return points;
			}
		},
		chartSubtitle: function() {
			if (this.selectedMarket === '全部') {
				return '全部菜市场';
			}
			return this.selectedMarket;
		},
		chartPriceRange: function() {
			if (this.chartData.length === 0) return 1;
			var prices = this.chartData.map(function(d) { return Number(d.price); });
			var minPrice = Math.min.apply(null, prices);
			var maxPrice = Math.max.apply(null, prices);
			var range = maxPrice - minPrice || 1;
			return range * 1.2;
		},
		chartMinPrice: function() {
			if (this.chartData.length === 0) return 0;
			var prices = this.chartData.map(function(d) { return Number(d.price); });
			var minPrice = Math.min.apply(null, prices);
			var maxPrice = Math.max.apply(null, prices);
			var range = maxPrice - minPrice || 1;
			return minPrice - range * 0.1;
		},
		chartMaxPrice: function() {
			if (this.chartData.length === 0) return 0;
			var prices = this.chartData.map(function(d) { return Number(d.price); });
			var minPrice = Math.min.apply(null, prices);
			var maxPrice = Math.max.apply(null, prices);
			var range = maxPrice - minPrice || 1;
			return maxPrice + range * 0.1;
		},
		linePathStyle: function() {
			return {};
		},
		svgLinePoints: function() {
			return '';
		},
		svgPolygonPoints: function() {
			return '';
		},
		addLocationText: function() {
			if (this.addData.province || this.addData.city || this.addData.district) {
				var parts = [this.addData.province, this.addData.city, this.addData.district];
				var result = [];
				for (var i = 0; i < parts.length; i++) {
					if (parts[i]) {
						result.push(parts[i]);
					}
				}
				return result.join(' ');
			}
			return '';
		}
	},
	onLoad: function(options) {
		if (options.vegetable_id) {
			this.vegetableId = options.vegetable_id;
		}
		if (options.name) {
			this.vegetableName = decodeURIComponent(options.name);
		}
		this.priceRecordObj = uniCloud.importObject('price-record');
		this.loadData();
	},
	methods: {
		loadData: function() {
			var self = this;
			self.loading = true;

			self.priceRecordObj.get_detail(self.vegetableId).then(function(res) {
				if (res.errCode === 0) {
					self.detail = res.data;
					self.selectedMarket = '全部';
					// 延迟绘制图表，确保DOM已渲染
					setTimeout(function() {
						self.drawChart();
					}, 100);
				} else {
					uni.showToast({
						title: res.errMsg || '加载失败',
						icon: 'none'
					});
				}
			}).catch(function(e) {
				console.log('Error:', e);
				uni.showToast({
					title: e.errMsg || '加载失败',
					icon: 'none'
				});
			}).finally(function() {
				self.loading = false;
			});
		},

		selectMarket: function(market) {
			this.selectedMarket = market;
			var self = this;
			setTimeout(function() {
				self.drawChart();
			}, 50);
		},

		drawChart: function() {
			// 使用CSS绘制图表，无需canvas
			return;
		},

		formatPrice: function(price) {
			return Number(price).toFixed(2);
		},

		formatDate: function(dateStr) {
			if (!dateStr) return '';
			var date = new Date(dateStr);
			var now = new Date();
			var diff = now - date;

			if (diff < 24 * 60 * 60 * 1000) {
				var hours = Math.floor(diff / (60 * 60 * 1000));
				if (hours < 1) {
					var minutes = Math.floor(diff / (60 * 1000));
					return minutes < 1 ? '刚刚' : minutes + '分钟前';
				}
				return hours + '小时前';
			}

			if (diff < 7 * 24 * 60 * 60 * 1000) {
				var days = Math.floor(diff / (24 * 60 * 60 * 1000));
				return days + '天前';
			}

			var month = (date.getMonth() + 1).toString();
			if (month.length < 2) month = '0' + month;
			var day = date.getDate().toString();
			if (day.length < 2) day = '0' + day;
			return month + '-' + day;
		},

		formatDetailDate: function(dateStr) {
			if (!dateStr) return '';
			var date = new Date(dateStr);
			var month = (date.getMonth() + 1).toString();
			if (month.length < 2) month = '0' + month;
			var day = date.getDate().toString();
			if (day.length < 2) day = '0' + day;
			var hour = date.getHours().toString();
			if (hour.length < 2) hour = '0' + hour;
			var minute = date.getMinutes().toString();
			if (minute.length < 2) minute = '0' + minute;
			return month + '-' + day + ' ' + hour + ':' + minute;
		},

		formatChartDate: function(timestamp) {
			var date = new Date(timestamp);
			var month = (date.getMonth() + 1).toString();
			if (month.length < 2) month = '0' + month;
			var day = date.getDate().toString();
			if (day.length < 2) day = '0' + day;
			return month + '-' + day;
		},

		getSegmentStyle: function(index) {
			var self = this;
			if (index >= self.chartData.length - 1) return {};

			var dataLength = Math.max(self.chartData.length - 1, 1);
			var x1 = (index / dataLength) * 90 + 5;
			var y1 = ((Number(self.chartData[index].price) - self.chartMinPrice) / self.chartPriceRange * 80 + 10);
			var x2 = ((index + 1) / dataLength) * 90 + 5;
			var y2 = ((Number(self.chartData[index + 1].price) - self.chartMinPrice) / self.chartPriceRange * 80 + 10);

			var dx = x2 - x1;
			var dy = y2 - y1;
			var length = Math.sqrt(dx * dx + dy * dy);
			var angle = Math.atan2(dy, dx) * 180 / Math.PI;

			// 使用内联样式字符串
			return 'left:' + x1 + '%;top:' + (100 - y1) + '%;width:' + length + '%;transform:rotate(' + angle + 'deg);';
		},

		closeEditModal: function() {
			this.showEditModal = false;
			var self = this;
			setTimeout(function() {
				self.drawChart();
			}, 100);
		},

		editRecord: function(record) {
			this.editData = {
				id: record.id,
				price: record.price.toString(),
				market_name: record.marketName
			};
			this.showEditModal = true;
		},

		showAddPriceModal: function() {
			var self = this;
			// 重置添加数据
			self.addData = {
				vegetable_id: self.vegetableId,
				vegetable_name: self.detail ? self.detail.vegetable_name : '',
				price: '',
				market_name: self.selectedMarket !== '全部' ? self.selectedMarket : '',
				province: '',
				city: '',
				district: '',
				location_text: ''
			};
			self.addRegionValue = [];
			self.showAddModal = true;
		},

		closeAddModal: function() {
			this.showAddModal = false;
			var self = this;
			setTimeout(function() {
				self.drawChart();
			}, 100);
		},

		onAddRegionChange: function(e) {
			this.addRegionValue = e.detail.value;
			this.addData.province = e.detail.value[0];
			this.addData.city = e.detail.value[1];
			this.addData.district = e.detail.value[2];
		},

		selectAddMarket: function(name) {
			this.addData.market_name = name;
			this.showMarketPicker = false;
		},

		selectEditMarket: function(name) {
			this.editData.market_name = name;
			this.showEditMarketPicker = false;
		},

		confirmAdd: function() {
			var self = this;

			if (!self.addData.price || self.addData.price <= 0) {
				uni.showToast({
					title: '请输入有效价格',
					icon: 'none'
				});
				return;
			}

			// 菜市场非必填
			if (!self.addData.market_name.trim()) {
				self.addData.market_name = '未命名菜市场';
			}

			// 组装位置文本
			self.addData.location_text = self.addLocationText;

			uni.showLoading({
				title: '添加中...'
			});

			self.priceRecordObj.add(self.addData).then(function(res) {
				if (res.errCode === 0) {
					uni.showToast({
						title: '添加成功',
						icon: 'success'
					});
					self.closeAddModal();
					self.loadData();
				} else {
					uni.showToast({
						title: res.errMsg || '添加失败',
						icon: 'none'
					});
				}
			}).catch(function(e) {
				console.log('Error:', e);
				uni.showToast({
					title: e.errMsg || '添加失败',
					icon: 'none'
				});
			}).finally(function() {
				uni.hideLoading();
			});
		},

		confirmEdit: function() {
			var self = this;

			if (!self.editData.price || self.editData.price <= 0) {
				uni.showToast({
					title: '请输入有效价格',
					icon: 'none'
				});
				return;
			}

			if (!self.editData.market_name.trim()) {
				uni.showToast({
					title: '请输入菜市场/超市名称',
					icon: 'none'
				});
				return;
			}

			uni.showLoading({ title: '更新中...' });

			self.priceRecordObj.update(self.editData.id, {
				price: parseFloat(self.editData.price),
				market_name: self.editData.market_name
			}).then(function(res) {
				if (res.errCode === 0) {
					uni.showToast({
						title: '更新成功',
						icon: 'success'
					});
					self.closeEditModal();
					self.loadData();
				} else {
					uni.showToast({
						title: res.errMsg || '更新失败',
						icon: 'none'
					});
				}
			}).catch(function(e) {
				console.log('Error:', e);
				uni.showToast({
					title: e.errMsg || '更新失败',
					icon: 'none'
				});
			}).finally(function() {
				uni.hideLoading();
			});
		},

		deleteRecord: function(record) {
			var self = this;

			uni.showModal({
				title: '确认删除',
				content: '确定要删除这条记录吗？',
				success: function(res) {
					if (res.confirm) {
						uni.showLoading({ title: '删除中...' });

						self.priceRecordObj.delete(record.id).then(function(res) {
							if (res.errCode === 0) {
								uni.showToast({
									title: '删除成功',
									icon: 'success'
								});
								self.loadData();
							} else {
								uni.showToast({
									title: res.errMsg || '删除失败',
									icon: 'none'
								});
							}
						}).catch(function(e) {
							console.log('Error:', e);
							uni.showToast({
								title: e.errMsg || '删除失败',
								icon: 'none'
							});
						}).finally(function() {
							uni.hideLoading();
						});
					}
				}
			});
		}
	},
	// 分享配置
	onShareAppMessage: function() {
		return {
			title: this.vegetableName + ' 最低价 ¥' + (this.detail ? this.formatPrice(this.detail.minPrice) : '0.00'),
			path: '/pages/detail/detail?vegetable_id=' + this.vegetableId + '&name=' + encodeURIComponent(this.vegetableName),
			imageUrl: ''
		};
	}
}
</script>

<style scoped>
.container {
	min-height: 100vh;
	background-color: #F5F5F5;
}

.loading {
	text-align: center;
	padding: 100rpx 0;
	color: #999;
}

.empty {
	text-align: center;
	padding: 100rpx 0;
	color: #999;
}

.detail {
	padding-bottom: 120rpx;
}

.header {
	background-color: #4CAF50;
	padding: 40rpx 30rpx;
	color: #fff;
}

.vegetable-name {
	font-size: 48rpx;
	font-weight: bold;
	display: block;
	margin-bottom: 30rpx;
}

.min-price-card {
	background-color: rgba(255, 255, 255, 0.2);
	border-radius: 16rpx;
	padding: 24rpx 30rpx;
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.min-info {
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.min-price-card .label {
	font-size: 26rpx;
	opacity: 0.9;
}

.min-price-card .market {
	font-size: 24rpx;
	opacity: 0.8;
}

.min-price-card .price {
	font-size: 56rpx;
	font-weight: bold;
}

/* 筛选器 */
.filter-section {
	background-color: #fff;
	padding: 20rpx 0;
	border-bottom: 1rpx solid #EEE;
}

.filter-tabs {
	display: flex;
	white-space: nowrap;
	padding: 0 20rpx;
}

.filter-tab {
	display: inline-block;
	padding: 12rpx 24rpx;
	margin-right: 16rpx;
	font-size: 28rpx;
	color: #666;
	background-color: #F5F5F5;
	border-radius: 20rpx;
}

.filter-tab.active {
	background-color: #4CAF50;
	color: #fff;
}

/* 图表 */
.chart-section {
	background-color: #fff;
	margin: 20rpx 30rpx;
	border-radius: 16rpx;
	padding: 30rpx 0;
}

.chart-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0 30rpx 20rpx;
}

.chart-title {
	font-size: 28rpx;
	font-weight: bold;
	color: #333;
}

.chart-subtitle {
	font-size: 24rpx;
	color: #999;
}

.css-chart {
	position: relative;
	height: 400rpx;
	padding: 30rpx 50rpx 40rpx 50rpx;
}

.chart-y-axis {
	position: absolute;
	left: 0;
	top: 30rpx;
	bottom: 40rpx;
	width: 40rpx;
}

.y-label {
	position: absolute;
	left: 5rpx;
	font-size: 20rpx;
	color: #999;
	transform: translateY(50%);
}

.chart-lines {
	position: absolute;
	left: 50rpx;
	right: 30rpx;
	top: 30rpx;
	bottom: 40rpx;
}

.chart-line {
	position: absolute;
	left: 0;
	right: 0;
	height: 1rpx;
	background-color: #EEEEEE;
}

.test-line {
	position: absolute;
	height: 4rpx;
}

.chart-lines-container {
	position: absolute;
	left: 50rpx;
	right: 30rpx;
	top: 30rpx;
	bottom: 40rpx;
}

.chart-line-segment {
	position: absolute;
	height: 4rpx;
	background-color: #4CAF50;
	border-radius: 2rpx;
	min-width: 2rpx;
	transform-origin: 0 50%;
	-webkit-transform-origin: 0 50%;
}

.chart-segments {
	position: absolute;
	left: 50rpx;
	right: 30rpx;
	top: 30rpx;
	bottom: 40rpx;
}

.chart-segment {
	position: absolute;
	height: 3rpx;
	background-color: #4CAF50;
	transform-origin: 0 50%;
	min-width: 1rpx;
}

.chart-points {
	position: absolute;
	left: 50rpx;
	right: 30rpx;
	top: 30rpx;
	bottom: 40rpx;
}

.chart-point {
	position: absolute;
	transform: translate(-50%, 50%);
}

.point-dot {
	width: 16rpx;
	height: 16rpx;
	background-color: #4CAF50;
	border-radius: 50%;
	border: 4rpx solid #fff;
	box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.15);
}

.point-label {
	position: absolute;
	top: -30rpx;
	left: 50%;
	transform: translateX(-50%);
	font-size: 22rpx;
	color: #FF5722;
	font-weight: bold;
	white-space: nowrap;
}

.point-date {
	position: absolute;
	bottom: -30rpx;
	left: 50%;
	transform: translateX(-50%);
	font-size: 20rpx;
	color: #999;
	white-space: nowrap;
}

.chart-canvas {
	display: none;
}

.records-section {
	padding: 30rpx;
}

.section-title {
	font-size: 32rpx;
	font-weight: bold;
	color: #333;
	display: block;
	margin-bottom: 20rpx;
}

.record-list {
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}

.record-item {
	background-color: #fff;
	border-radius: 16rpx;
	padding: 30rpx;
	position: relative;
}

.record-item.min-price {
	border: 2rpx solid #FF5722;
}

.record-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 16rpx;
}

.market-name {
	font-size: 32rpx;
	font-weight: bold;
	color: #333;
}

.tags {
	display: flex;
	gap: 12rpx;
	align-items: center;
}

.min-tag {
	background-color: #FF5722;
	color: #fff;
	font-size: 22rpx;
	padding: 6rpx 16rpx;
	border-radius: 8rpx;
}

.latest-tag {
	background-color: #4CAF50;
	color: #fff;
	font-size: 22rpx;
	padding: 6rpx 16rpx;
	border-radius: 8rpx;
}

.record-body {
	display: flex;
	align-items: center;
	gap: 20rpx;
	margin-bottom: 12rpx;
}

.record-item .price {
	font-size: 44rpx;
	font-weight: bold;
	color: #FF5722;
}

.location {
	font-size: 24rpx;
	color: #4CAF50;
	background-color: #E8F5E9;
	padding: 6rpx 16rpx;
	border-radius: 8rpx;
}

.record-footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.date {
	font-size: 24rpx;
	color: #999;
}

.record-footer .actions {
	display: flex;
	gap: 16rpx;
}

.edit-btn {
	padding: 10rpx 20rpx;
	background-color: #4CAF50;
	color: #fff;
	font-size: 24rpx;
	border: none;
	border-radius: 8rpx;
}

.delete-btn {
	padding: 10rpx 20rpx;
	background-color: #F44336;
	color: #fff;
	font-size: 24rpx;
	border: none;
	border-radius: 8rpx;
}

.bottom-actions {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	padding: 20rpx 30rpx;
	background-color: #fff;
	border-top: 1rpx solid #EEE;
	display: flex;
	gap: 20rpx;
}

.action-btn {
	flex: 1;
	height: 80rpx;
	border-radius: 40rpx;
	font-size: 30rpx;
	border: none;
}

.add-price-btn {
	background-color: #4CAF50;
	color: #fff;
}

.share-btn {
	background-color: #fff;
	color: #4CAF50;
	border: 2rpx solid #4CAF50;
}

/* 弹窗样式 */
.modal-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 1000;
	display: flex;
	align-items: flex-end;
}

.modal-content {
	width: 100%;
	max-height: 70vh;
	background-color: #fff;
	border-radius: 32rpx 32rpx 0 0;
	display: flex;
	flex-direction: column;
	position: relative;
	z-index: 1001;
	overflow: hidden;
}

.modal-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 30rpx;
	border-bottom: 1rpx solid #EEE;
}

.modal-title {
	font-size: 32rpx;
	font-weight: bold;
	color: #333;
}

.modal-close {
	font-size: 28rpx;
	color: #4CAF50;
}

/* 编辑表单 */
.edit-form-scroll {
	max-height: 60vh;
}

.edit-form {
	padding: 30rpx;
}

.form-item {
	margin-bottom: 30rpx;
}

.form-label {
	display: block;
	font-size: 28rpx;
	color: #666;
	margin-bottom: 12rpx;
}

.form-input {
	width: 100%;
	height: 80rpx;
	background-color: #F5F5F5;
	border-radius: 8rpx;
	padding: 0 20rpx;
	font-size: 28rpx;
	box-sizing: border-box;
}

.submit-btn {
	width: 100%;
	height: 80rpx;
	background-color: #4CAF50;
	color: #fff;
	font-size: 30rpx;
	border-radius: 40rpx;
	border: none;
}

.input-wrapper {
	display: flex;
	align-items: center;
	justify-content: space-between;
	background-color: #F5F5F5;
	border-radius: 8rpx;
	padding: 0 20rpx;
}

.input-placeholder {
	color: #999;
}

.market-input {
	flex: 1;
	background-color: transparent;
	padding: 0;
}

.disabled {
	background-color: #EEEEEE;
	color: #999;
}

.input-with-btn {
	display: flex;
	align-items: center;
	gap: 16rpx;
}

.input-with-btn .form-input {
	flex: 1;
	background-color: #F5F5F5;
}

.select-btn {
	padding: 10rpx 24rpx;
	background-color: #4CAF50;
	color: #fff;
	font-size: 26rpx;
	border: none;
	border-radius: 8rpx;
	white-space: nowrap;
}

/* 菜市场选择弹窗 */
.picker-overlay {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: flex-end;
}

.picker-overlay-fixed {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 2000;
	display: flex;
	align-items: flex-end;
}

.picker-content {
	width: 100%;
	max-height: 50vh;
	background-color: #fff;
	border-radius: 32rpx 32rpx 0 0;
	display: flex;
	flex-direction: column;
}

.picker-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 30rpx;
	border-bottom: 1rpx solid #EEE;
}

.picker-title {
	font-size: 32rpx;
	font-weight: bold;
	color: #333;
}

.picker-close {
	font-size: 28rpx;
	color: #4CAF50;
}

.vegetable-list {
	flex: 1;
	padding: 20rpx 30rpx;
}

.vegetable-item {
	padding: 24rpx 0;
	border-bottom: 1rpx solid #F5F5F5;
	font-size: 30rpx;
	color: #333;
}

.vegetable-item:last-child {
	border-bottom: none;
}

.empty-market {
	padding: 60rpx 0;
	text-align: center;
	font-size: 28rpx;
	color: #999;
}
</style>
