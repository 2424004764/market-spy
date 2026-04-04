<template>
	<view class="container" :style="pageTopPaddingStyle">
		<custom-nav :statusBarHeight="statusBarHeight" :title="detail ? detail.vegetable_name : '价格详情'" :showBack="true"
			backIcon="/static/return.png" :backIconWidth="36" :backIconHeight="36" :backSize="52" :titleSize="32"
			:titleMaxWidth="520" :titleDecor="true" @back="goBackOrHome" />

		<view v-if="loading" class="state-wrap">
			<text class="state-text">加载中...</text>
		</view>

		<view v-else-if="detail" class="detail-page" @click="showMenuId = ''">
			<view class="hero-card">
				<view class="hero-left">
					<view class="hero-emoji">{{ getCategoryEmoji(detail.category) }}</view>
					<view class="hero-text">
						<text class="vegetable-name">{{ detail.vegetable_name }}</text>
						<text class="hero-meta">{{ detail.category || '其他' }} · 共 {{ filteredRecords.length }} 条记录</text>
					</view>
				</view>
				<view class="hero-right">
					<text class="min-label">历史最低</text>
					<view class="hero-price-row">
						<text class="price-symbol">¥</text>
						<text class="price-integer">{{ getPriceInteger(detail.minPrice) }}</text>
						<text class="price-decimal">.{{ getPriceDecimal(detail.minPrice) }}</text>
					</view>
					<text v-if="detail.minPriceMarket" class="hero-market">{{ detail.minPriceMarket }}</text>
				</view>
				<view class="hero-right-max">
					<text class="max-label">历史最高</text>
					<view class="hero-price-row">
						<text class="price-symbol price-symbol-max">¥</text>
						<text class="price-integer price-integer-max">{{ getPriceInteger(detail.maxPrice) }}</text>
						<text class="price-decimal price-decimal-max">.{{ getPriceDecimal(detail.maxPrice) }}</text>
					</view>
					<text v-if="detail.maxPriceMarket" class="hero-market">{{ detail.maxPriceMarket }}</text>
				</view>
			</view>

			<view class="filter-section">
				<scroll-view class="filter-tabs" scroll-x enable-flex>
					<view class="filter-tab" :class="{ active: selectedMarket === '全部' }" @click="selectMarket('全部')">
						全部菜市场
					</view>
					<view v-for="record in displayMarketRecords" :key="record.marketName || 'default'"
						class="filter-tab" :class="{ active: selectedMarket === record.marketName }"
						@click="selectMarket(record.marketName)">
						{{ record.marketName }}
					</view>
				</scroll-view>
			</view>

			<view v-if="chartData.length > 0" class="chart-section">
				<view class="chart-header">
					<text class="chart-title">价格趋势</text>
					<text class="chart-subtitle">{{ chartSubtitle }}</text>
				</view>
				<view class="css-chart">
					<view class="chart-y-axis">
						<view v-for="(label, index) in chartAxisLabels" :key="'y-' + index" class="y-label"
							:style="{ bottom: getAxisBottom(index) + '%' }">
							{{ label }}
						</view>
					</view>
					<view class="chart-lines">
						<view v-for="(label, index) in chartAxisLabels" :key="'line-' + index" class="chart-line"
							:style="{ bottom: getAxisBottom(index) + '%' }"></view>
					</view>
					<view class="chart-lines-container">
						<view v-for="(point, index) in chartSegments" :key="point._id + '-seg'"
							class="chart-line-segment" :style="getSegmentStyle(index)"></view>
					</view>
					<view class="chart-points">
						<view v-for="point in chartData" :key="point._id" class="chart-point"
							:style="getPointStyle(point)">
							<view class="point-dot"></view>
							<view class="point-label">{{ formatPrice(point.price) }}</view>
							<view v-if="shouldShowDate(point)" class="point-date">
								{{ formatChartDate(point.date) }}
							</view>
						</view>
					</view>
				</view>
			</view>

			<view class="records-section">
				<view class="section-title">
					<text class="title-icon">📈</text>
					<text>价格记录（{{ filteredRecords.length }}条）</text>
				</view>

				<view class="record-list" @click="showMenuId = ''">
					<view v-for="record in filteredRecords" :key="record.id" class="record-item"
						:class="{ 'menu-active': showMenuId === record.id }">
						<view class="record-card">
							<view class="record-left">
								<text class="market-name">{{ record.marketName || record.location || '' }}</text>
								<view class="price-info">
									<view class="price-group">
										<text class="price-label">单价</text>
										<text class="price-currency">¥</text>
										<text class="price-integer">{{ getPriceInteger(record.price) }}</text>
										<text class="price-decimal">.{{ getPriceDecimal(record.price) }}</text>
									</view>
									<view v-if="record.totalAmount" class="total-group">
										<text class="total-label">总价</text>
										<text class="total-amount">¥{{ formatPrice(record.totalAmount) }}</text>
									</view>
								</view>
							</view>
							<view class="record-right">
								<view class="record-tags">
									<text v-if="record.price === detail.minPrice" class="record-tag min-tag">最低</text>
									<text v-if="record.price === detail.maxPrice" class="record-tag max-tag">最高</text>
									<text v-if="record.isLatest" class="record-tag latest-tag">最新</text>
								</view>
								<text class="record-date">{{ formatDetailDate(record.recordDate) }}</text>
							</view>
							<view class="more-btn" :class="{ 'menu-open': showMenuId === record.id }"
								:data-idx="record.id" @click.stop="toggleMenu(record.id)">
								<text class="more-icon">···</text>
								<view class="action-menu menu-up" :class="{ visible: showMenuId === record.id }"
									@click.stop>
									<view class="menu-item" @click="editRecord(record)">
										<text class="menu-icon">✎</text>
										<text>编辑</text>
									</view>
									<view class="menu-item menu-item-delete" @click="deleteRecord(record)">
										<text class="menu-icon">🗑</text>
										<text>删除</text>
									</view>
								</view>
							</view>
						</view>

						<view v-if="record.remark" class="remark-row">
							<text class="remark-text">{{ record.remark }}</text>
						</view>
					</view>
				</view>
			</view>

			<view class="bottom-actions" @click="showMenuId = ''">
				<button class="primary-btn" hover-class="btn-hover" @click="showAddPriceModal">
					<text class="btn-icon">+</text>
					<text>添加价格</text>
				</button>
			</view>
		</view>

		<view v-else class="state-wrap">
			<text class="state-text">暂无记录</text>
		</view>

		<add-price-modal :show="showAddModal" title="添加价格" submitText="确认添加"
			:vegetableName="detail ? detail.vegetable_name : vegetableName"
			:defaultMarketName="selectedMarket !== '全部' ? selectedMarket : ''" :initialFormData="addFormData" :marketList="marketList"
			@close="closeAddModal" @submit="handleAddSubmit" />

		<add-price-modal :show="showEditModal" title="编辑记录" submitText="确认修改"
			:vegetableName="detail ? detail.vegetable_name : vegetableName" :initialFormData="editFormData"
			:marketList="marketList" @close="closeEditModal" @submit="handleEditSubmit" />
	</view>
</template>

<script>
	import AddPriceModal from '@/components/add-price-modal/add-price-modal.vue';
	import CustomNav from '@/components/custom-nav/custom-nav.vue';
	import pageMixin from '@/common/page.js';
	import uiHelper from '@/common/ui.js';
	import loginManager from '@/common/login.js';

	function buildDateKey(dateValue) {
		var date = new Date(dateValue);
		return date.getFullYear() + '-' +
			String(date.getMonth() + 1).padStart(2, '0') + '-' +
			String(date.getDate()).padStart(2, '0');
	}

	export default {
		mixins: [pageMixin],
		components: {
			AddPriceModal: AddPriceModal,
			CustomNav: CustomNav
		},
		data: function() {
			return {
				vegetableName: '',
				detail: null,
				loading: false,
				showEditModal: false,
				showAddModal: false,
				editRecordId: '',
				selectedMarket: '全部',
				editFormData: {},
				addFormData: {},
				marketList: [],
				priceRecordObj: null,
				chartPlotWidth: 0,
				chartPlotHeight: 0,
				showMenuId: '',
				hasLoaded: false
			};
		},
		computed: {
			displayMarketRecords: function() {
				var self = this;
				if (!self.detail || !self.detail.records) {
					return [];
				}
				return self.detail.records.filter(function(record) {
					return self.hasMarketName(record.marketName);
				});
			},
			filteredRecords: function() {
				var self = this;
				if (!self.detail || !self.detail.records) {
					return [];
				}

				self.marketList = self.detail.records
					.map(function(record) {
						return record.marketName;
					})
					.filter(function(name) {
						return self.hasMarketName(name);
					});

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
							province: marketRecord.province,
							city: marketRecord.city,
							district: marketRecord.district,
							price: Number(item.price) || 0,
							recordDate: item.recordDate || item.createTime || item.updateTime,
							isLatest: j === history.length - 1,
							remark: item.remark || '',
							totalAmount: Number(item.total_amount) || 0
						});
					}
				}

				allRecords.sort(function(a, b) {
					return new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime();
				});

				if (self.selectedMarket === '全部') {
					return allRecords;
				}

				return allRecords.filter(function(record) {
					return record.marketName === self.selectedMarket;
				});
			},
			chartData: function() {
				var self = this;
				if (!self.detail || !self.detail.records) {
					return [];
				}

				var records = self.detail.records;
				var dailyMap = {};
				var marketRecord = null;
				var history = [];
				var i = 0;
				var j = 0;
				var item = null;
				var itemDateValue = null;
				var itemTime = 0;
				var dateKey = '';

				if (self.selectedMarket === '全部') {
					for (i = 0; i < records.length; i++) {
						history = records[i].history || [];
						for (j = 0; j < history.length; j++) {
							item = history[j];
							itemDateValue = item.recordDate || item.createTime || item.updateTime;
							itemTime = new Date(itemDateValue).getTime();
							dateKey = buildDateKey(itemDateValue);

							if (!dailyMap[dateKey] || itemTime > dailyMap[dateKey].date) {
								dailyMap[dateKey] = {
									_id: 'chart-point-' + dateKey,
									price: Number(item.price) || 0,
									date: itemTime,
									marketName: records[i].marketName
								};
							}
						}
					}
				} else {
					for (i = 0; i < records.length; i++) {
						if (records[i].marketName === self.selectedMarket) {
							marketRecord = records[i];
							break;
						}
					}

					if (!marketRecord) {
						return [];
					}

					history = marketRecord.history || [];
					for (j = 0; j < history.length; j++) {
						item = history[j];
						itemDateValue = item.recordDate || item.createTime || item.updateTime;
						itemTime = new Date(itemDateValue).getTime();
						dateKey = buildDateKey(itemDateValue);

						if (!dailyMap[dateKey] || itemTime > dailyMap[dateKey].date) {
							dailyMap[dateKey] = {
								_id: 'chart-point-' + self.selectedMarket + '-' + dateKey,
								price: Number(item.price) || 0,
								date: itemTime,
								marketName: marketRecord.marketName
							};
						}
					}
				}

				var sortedKeys = Object.keys(dailyMap).sort(function(a, b) {
					return a.localeCompare(b);
				});

				var points = [];
				for (i = 0; i < sortedKeys.length; i++) {
					points.push(dailyMap[sortedKeys[i]]);
				}
				return points;
			},
			chartSubtitle: function() {
				if (this.selectedMarket === '全部') {
					return '全部菜市场 · 按日最新价';
				}
				return this.selectedMarket + ' · 按日最新价';
			},
			chartPriceRange: function() {
				if (!this.chartData.length) return 1;
				var prices = this.chartData.map(function(item) {
					return Number(item.price) || 0;
				});
				var minPrice = Math.min.apply(null, prices);
				var maxPrice = Math.max.apply(null, prices);
				var range = maxPrice - minPrice || 1;
				return range * 1.2;
			},
			chartMinPrice: function() {
				if (!this.chartData.length) return 0;
				var prices = this.chartData.map(function(item) {
					return Number(item.price) || 0;
				});
				var minPrice = Math.min.apply(null, prices);
				var maxPrice = Math.max.apply(null, prices);
				var range = maxPrice - minPrice || 1;
				return minPrice - range * 0.1;
			},
			chartAxisLabels: function() {
				var labels = [];
				for (var i = 0; i < 5; i++) {
					labels.push((this.chartMinPrice + (this.chartPriceRange / 4) * i).toFixed(2));
				}
				return labels;
			},
			chartSegments: function() {
				if (!this.chartData || this.chartData.length <= 1) {
					return [];
				}
				return this.chartData.slice(0, -1);
			}
		},
		onLoad: function(options) {
			if (options && options.vegetable_name) {
				this.vegetableName = decodeURIComponent(options.vegetable_name);
			} else if (options && options.name) {
				this.vegetableName = decodeURIComponent(options.name);
			}
			this.priceRecordObj = loginManager.getPriceRecordObj();
			this.loadData();
		},
		onShow: function() {
			if (this.hasLoaded) {
				return;
			}
			this.loadData();
		},
		methods: {
			toggleMenu: function(recordId) {
				if (this.showMenuId === recordId) {
					this.showMenuId = '';
				} else {
					this.showMenuId = recordId;
				}
			},
			loadData: function() {
				var self = this;
				if (!self.vegetableName) {
					self.loading = false;
					return;
				}
				self.loading = true;

				loginManager.callWithLogin(function() {
					return self.priceRecordObj.get_detail(self.vegetableName);
				}).then(function(res) {
					if (res.errCode === 0) {
						self.applyDetailData(res.data);
					} else {
						uni.showToast({
							title: res.errMsg || '加载失败',
							icon: 'none'
						});
					}
				}).catch(function(error) {
					console.log('Error:', error);
					uni.showToast({
						title: error.errMsg || '加载失败',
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
					self.measureChartPlot();
				}, 60);
			},
			hasMarketName: function(name) {
				return !!name;
			},
			measureChartPlot: function() {
				var self = this;
				if (!self.chartData.length) {
					self.chartPlotWidth = 0;
					self.chartPlotHeight = 0;
					return;
				}
				uni.createSelectorQuery()
					.in(self)
					.select('.chart-lines-container')
					.boundingClientRect(function(rect) {
						if (rect) {
							self.chartPlotWidth = rect.width || 0;
							self.chartPlotHeight = rect.height || 0;
						}
					})
					.exec();
			},
			getAxisBottom: function(index) {
				return 10 + index * 20;
			},
			getChartPosition: function(index) {
				var dataLength = Math.max(this.chartData.length - 1, 1);
				var ratioX = (index / dataLength) * 0.9 + 0.05;
				var ratioY = ((Number(this.chartData[index].price) - this.chartMinPrice) / this.chartPriceRange) *
					0.66 + 0.14;

				if (this.chartPlotWidth > 0 && this.chartPlotHeight > 0) {
					return {
						x: ratioX * this.chartPlotWidth,
						y: ratioY * this.chartPlotHeight,
						unit: 'px'
					};
				}

				return {
					x: ratioX * 100,
					y: ratioY * 100,
					unit: '%'
				};
			},
			getSegmentStyle: function(index) {
				var start = this.getChartPosition(index);
				var end = this.getChartPosition(index + 1);
				var x1 = start.x;
				var y1 = start.y;
				var x2 = end.x;
				var y2 = end.y;
				var unit = start.unit;
				var dx = x2 - x1;
				var dy = y2 - y1;
				var length = Math.sqrt(dx * dx + dy * dy);
				var angle = Math.atan2(dy, dx) * 180 / Math.PI;

				return 'left:' + x1 + unit + ';bottom:' + y1 + unit + ';width:' + length + unit +
					';transform:rotate(' + (-angle) + 'deg);';
			},
			getPointStyle: function(point) {
				var index = this.chartData.indexOf(point);
				if (index === -1) {
					return '';
				}
				var position = this.getChartPosition(index);
				return 'left:' + position.x + position.unit + ';bottom:' + position.y + position.unit + ';';
			},
			shouldShowDate: function(point) {
				var index = this.chartData.indexOf(point);
				if (index === -1) {
					return false;
				}
				var step = Math.max(Math.ceil(this.chartData.length / 5), 1);
				return index % step === 0 || index === this.chartData.length - 1;
			},
			formatPrice: function(price) {
				return uiHelper.formatPrice(price);
			},
			formatDetailDate: function(dateStr) {
				return uiHelper.formatMonthDayTime(dateStr);
			},
			formatChartDate: function(timestamp) {
				return uiHelper.formatMonthDay(timestamp);
			},
			applyDetailData: function(detailData) {
				if (!detailData) {
					return;
				}
				this.detail = detailData;
				this.vegetableName = detailData.vegetable_name || this.vegetableName;
				this.marketList = (detailData.records || [])
					.map(function(record) {
						return record.marketName;
					})
					.filter(this.hasMarketName);
				this.hasLoaded = true;
				if (this.selectedMarket !== '全部') {
					var exists = false;
					for (var i = 0; i < (detailData.records || []).length; i++) {
						if (detailData.records[i].marketName === this.selectedMarket) {
							exists = true;
							break;
						}
					}
					if (!exists) {
						this.selectedMarket = '全部';
					}
				}
				var self = this;
				setTimeout(function() {
					self.measureChartPlot();
				}, 80);
			},
			showAddPriceModal: function() {
				this.addFormData = {
					vegetable_name: this.detail ? this.detail.vegetable_name : this.vegetableName,
					category: this.detail && this.detail.category ? this.detail.category : '其他',
					market_name: this.selectedMarket !== '全部' ? this.selectedMarket : ''
				};
				this.showAddModal = true;
			},
			closeAddModal: function() {
				this.showAddModal = false;
				this.addFormData = {};
				var self = this;
				setTimeout(function() {
					self.measureChartPlot();
				}, 80);
			},
			handleAddSubmit: function(formData) {
				var self = this;
				uni.showLoading({
					title: '添加中...'
				});

				loginManager.callWithLogin(function() {
					return self.priceRecordObj.add(formData);
				}).then(function(res) {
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
				}).catch(function(error) {
					console.log('Error:', error);
					uni.showToast({
						title: error.errMsg || '添加失败',
						icon: 'none'
					});
				}).finally(function() {
					uni.hideLoading();
				});
			},
			editRecord: function(record) {
				this.showMenuId = '';
				this.editRecordId = record.id;
				this.editFormData = {
					vegetable_name: this.detail ? this.detail.vegetable_name : this.vegetableName,
					category: this.detail && this.detail.category ? this.detail.category : '其他',
					price: record.price,
					market_name: record.marketName || '',
					province: record.province || '',
					city: record.city || '',
					district: record.district || '',
					location_text: record.location || '',
					total_amount: record.totalAmount || '',
					remark: record.remark || ''
				};
				this.showEditModal = true;
			},
			closeEditModal: function() {
				this.showEditModal = false;
				this.editRecordId = '';
				this.editFormData = {};
				this.showMenuId = '';
				var self = this;
				setTimeout(function() {
					self.measureChartPlot();
				}, 80);
			},
			handleEditSubmit: function(formData) {
				var self = this;
				self.showMenuId = '';
				uni.showLoading({
					title: '更新中...'
				});

				var updateData = {
					category: formData.category || '其他',
					price: parseFloat(formData.price),
					market_name: formData.market_name || '',
					province: formData.province || '',
					city: formData.city || '',
					district: formData.district || '',
					location_text: formData.location_text || '',
					remark: formData.remark || '',
					total_amount: formData.total_amount ? parseFloat(formData.total_amount) : null
				};

				loginManager.callWithLogin(function() {
					return self.priceRecordObj.update(self.editRecordId, updateData);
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
				}).catch(function(error) {
					console.log('Error:', error);
					uni.showToast({
						title: error.errMsg || '更新失败',
						icon: 'none'
					});
				}).finally(function() {
					uni.hideLoading();
				});
			},
			// 当记录为空时返回上一页或首页
			goBackWhenEmpty: function() {
				console.log('goBackWhenEmpty 被调用');
				uni.showToast({
					title: '已删除全部记录',
					icon: 'none'
				});
				setTimeout(function() {
					uni.navigateBack({
						delta: 1,
						fail: function() {
							uni.reLaunch({
								url: '/pages/index/index'
							});
						}
					});
				}, 1500);
			},

			deleteRecord: function(record) {
					var self = this;
					self.showMenuId = '';
					uni.showModal({
							title: '确认删除1',
							content: '确定要删除这条记录吗？',
							success: function(res) {
								if (!res.confirm) {
									return;
								}

								uni.showLoading({
									title: '删除中...'
								});

								loginManager.callWithLogin(function() {
									return self.priceRecordObj.delete(record.id);
								}).then(function(deleteRes) {
									console.log('11', deleteRes)
									if (deleteRes.errCode !== 0) {
										uni.showToast({
											title: deleteRes.errMsg || '删除失败',
											icon: 'none'
										});
										return;
									}

									uni.showToast({
										title: '删除成功',
										icon: 'success'
									});

									return loginManager.callWithLogin(function() {
										return self.priceRecordObj.get_detail(self.vegetableName);
									}).then(function(detailRes) {
										console.log('删除后查询详情结果:', detailRes);
										console.log('errCode:', detailRes.errCode);
										console.log('判断条件:', detailRes.errCode === 'NOT_FOUND');
										// 判断是否没有记录了
										if (detailRes.errCode === 'NOT_FOUND' || !detailRes.data ||
											(detailRes.data.records && detailRes.data.records
												.length === 0)) {
											console.log('触发返回上一页');
											self.goBackWhenEmpty();
											return;
										}

										var records = detailRes.data.records || [];
										var totalRecords = 0;
										for (var i = 0; i < records.length; i++) {
											totalRecords += (records[i].history || []).length;
										}

										if (totalRecords === 0) {
											self.goBackWhenEmpty();
											return;
										}

										self.loadData();
									});
								}).catch(function(error) {
									console.log('Error:', error);
									// 如果是"暂无记录"错误，说明删除了最后一条记录，返回上一页
									// 检查是否是"暂无记录"错误
									var errorStr = JSON.stringify(error) + (error.errMsg || '') + (error
										.message || '') + (error.errCode || '');
									if (errorStr.indexOf('暂无') > -1 || errorStr.indexOf('NOT_FOUND') > -
										1 || errorStr.indexOf('not_found') > -1) {
										console.log('检测到暂无记录错误，准备返回');
										self.goBackWhenEmpty();
										return;
									}
									uni.showToast({
										title: error.errMsg || '删除失败',
										icon: 'none'
									});
								}).finally(function() {
									uni.hideLoading();
								});
					}
					});
							},
			getCategoryEmoji: function(category) {
				var emojiMap = {
					'叶菜类': '🥬',
					'根茎类': '🥕',
					'瓜果类': '🍅',
					'豆类': '🫘',
					'葱姜蒜': '🧄',
					'菌菇类': '🍄',
					'肉类': '🥩',
					'海鲜类': '🦐',
					'蛋类': '🥚',
					'豆制品': '🧈',
					'水果类': '🍎',
					'其他': '🛒'
				};
				return emojiMap[category] || '🛒';
			},
			getPriceInteger: function(price) {
				return uiHelper.getPriceParts(price).integer;
			},
			getPriceDecimal: function(price) {
				return uiHelper.getPriceParts(price).decimal;
			}
		}
	}
</script>

<style scoped>
	.container {
		min-height: 100vh;
		background: #F5F7F5;
	}

	.state-wrap {
		padding: 240rpx 40rpx 80rpx;
		text-align: center;
	}

	.state-text {
		font-size: 28rpx;
		color: #AAA;
	}

	.detail-page {
		padding: 20rpx 20rpx 160rpx;
	}

	/* Hero 卡片 */
	.hero-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		padding: 24rpx;
		border-radius: 20rpx;
		background: #fff;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.06);
	}

	.hero-left {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 16rpx;
		min-width: 0;
	}

	.hero-emoji {
		width: 80rpx;
		height: 80rpx;
		border-radius: 16rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 44rpx;
		background: linear-gradient(135deg, #F0FDF4 0%, #E8F5E9 100%);
		flex-shrink: 0;
	}

	.hero-text {
		flex: 1;
		min-width: 0;
	}

	.vegetable-name {
		font-size: 32rpx;
		font-weight: bold;
		color: #333;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		word-break: break-all;
		line-height: 1.3;
	}

	.hero-meta {
		font-size: 24rpx;
		color: #999;
		margin-top: 4rpx;
	}

	.hero-right {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 12rpx 16rpx;
		border-radius: 16rpx;
		background: linear-gradient(135deg, #FFF9F5 0%, #FFF4EB 100%);
		flex-shrink: 0;
		min-width: 140rpx;
	}

	.min-label {
		font-size: 20rpx;
		color: #FF8A50;
		letter-spacing: 2rpx;
	}

	.hero-price-row {
		display: flex;
		align-items: baseline;
		justify-content: center;
		margin: 4rpx 0;
	}

	.price-symbol {
		font-size: 20rpx;
		color: #FF5722;
		font-weight: 600;
	}

	.price-integer {
		font-size: 40rpx;
		font-weight: 800;
		color: #FF5722;
		line-height: 1;
	}

	.price-decimal {
		font-size: 22rpx;
		font-weight: 700;
		color: #FF5722;
	}

	.hero-market {
		font-size: 20rpx;
		color: #AAA;
		margin-top: 2rpx;
	}

	/* 历史最高价格卡片 */
	.hero-right-max {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 12rpx 16rpx;
		border-radius: 16rpx;
		background: linear-gradient(135deg, #FFF0F0 0%, #FFEBEB 100%);
		flex-shrink: 0;
		min-width: 140rpx;
	}

	.max-label {
		font-size: 20rpx;
		color: #FF3B30;
		letter-spacing: 2rpx;
	}

	.price-symbol-max {
		color: #FF3B30;
	}

	.price-integer-max {
		color: #FF3B30;
	}

	.price-decimal-max {
		color: #FF3B30;
	}

	/* 筛选标签 */
	.filter-section {
		margin-top: 16rpx;
		padding: 16rpx 20rpx;
		border-radius: 20rpx;
		background: #fff;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.06);
	}

	.filter-tabs {
		white-space: nowrap;
	}

	.filter-tab {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 10rpx 20rpx;
		margin-right: 12rpx;
		border-radius: 20rpx;
		background: #F5F5F5;
		color: #666;
		font-size: 26rpx;
	}

	.filter-tab:last-child {
		margin-right: 0;
	}

	.filter-tab.active {
		background: linear-gradient(135deg, #00C853 0%, #00E676 100%);
		color: #fff;
		font-weight: 600;
	}

	/* 图表区域 */
	.chart-section {
		margin-top: 16rpx;
		padding: 24rpx 20rpx 20rpx;
		border-radius: 20rpx;
		background: #fff;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.06);
	}

	.chart-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 16rpx;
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
		padding: 20rpx 20rpx 20rpx 60rpx;
	}

	.chart-y-axis {
		position: absolute;
		left: 0;
		top: 30rpx;
		bottom: 50rpx;
		width: 60rpx;
	}

	.y-label {
		position: absolute;
		left: 0;
		font-size: 20rpx;
		color: #CCC;
		transform: translateY(50%);
	}

	.chart-lines,
	.chart-lines-container,
	.chart-points {
		position: absolute;
		left: 64rpx;
		right: 16rpx;
		top: 34rpx;
		bottom: 54rpx;
	}

	.chart-line {
		position: absolute;
		left: 0;
		right: 0;
		height: 1rpx;
		background: #F0F0F0;
	}

	.chart-line-segment {
		position: absolute;
		height: 4rpx;
		border-radius: 2rpx;
		background: linear-gradient(90deg, #00C853 0%, #00E676 100%);
		transform-origin: 0 50%;
	}

	.chart-point {
		position: absolute;
		transform: translate(-50%, 50%);
	}

	.point-dot {
		width: 12rpx;
		height: 12rpx;
		border-radius: 50%;
		background: #00C853;
		border: 3rpx solid #fff;
		box-shadow: 0 2rpx 8rpx rgba(0, 200, 83, 0.3);
	}

	.point-label {
		position: absolute;
		top: -30rpx;
		left: 50%;
		transform: translateX(-50%);
		padding: 4rpx 10rpx;
		border-radius: 8rpx;
		background: #FF5722;
		color: #fff;
		font-size: 20rpx;
		font-weight: bold;
		white-space: nowrap;
		box-shadow: 0 2rpx 8rpx rgba(255, 87, 34, 0.3);
	}

	.point-date {
		position: absolute;
		bottom: -32rpx;
		left: 50%;
		transform: translateX(-50%);
		font-size: 20rpx;
		color: #CCC;
		white-space: nowrap;
	}

	/* 记录列表 */
	.records-section {
		margin-top: 16rpx;
		padding: 24rpx 0 20rpx;
		border-radius: 20rpx;
		background: transparent;
		box-shadow: none;
	}

	.section-title {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin-bottom: 16rpx;
		padding: 0 4rpx;
		font-size: 26rpx;
		font-weight: 600;
		color: #666;
	}

	.title-icon {
		font-size: 24rpx;
	}

	.record-list {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
	}

	.record-item {
		position: relative;
		z-index: 1;
		background: #fff;
		border-radius: 24rpx;
		border: 1rpx solid rgba(60, 60, 67, 0.08);
		box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.04);
		overflow: visible;
	}

	.record-item.menu-active {
		z-index: 12;
	}

	.record-item:active {
		box-shadow: 0 4rpx 14rpx rgba(15, 23, 42, 0.03);
	}

	.record-card {
		display: flex;
		align-items: center;
		padding: 24rpx 22rpx;
		gap: 18rpx;
		position: relative;
	}

	.record-left {
		flex: 1;
		min-width: 0;
	}

	.market-name {
		font-size: 28rpx;
		font-weight: 600;
		color: #1C1C1E;
		margin-bottom: 10rpx;
		display: -webkit-box;
		-webkit-line-clamp: 1;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.record-card .price-info {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 14rpx;
	}

	.record-card .price-group {
		display: flex;
		align-items: baseline;
		gap: 2rpx;
	}

	.price-label {
		font-size: 22rpx;
		color: #8E8E93;
	}

	.record-card .price-currency {
		font-size: 20rpx;
		color: #FF6A3D;
		font-weight: 600;
	}

	.record-card .price-integer {
		font-size: 38rpx;
		font-weight: 800;
		color: #FF6A3D;
		line-height: 1;
		letter-spacing: -1rpx;
	}

	.record-card .price-decimal {
		font-size: 22rpx;
		font-weight: 700;
		color: #FF6A3D;
	}

	.total-group {
		display: flex;
		align-items: baseline;
		gap: 4rpx;
		padding: 6rpx 12rpx;
		border-radius: 999rpx;
		background: #F2F2F7;
	}

	.total-label {
		font-size: 20rpx;
		color: #8E8E93;
	}

	.total-amount {
		font-size: 24rpx;
		font-weight: 600;
		color: #34C759;
	}

	.record-right {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 8rpx;
		flex-shrink: 0;
		min-width: 124rpx;
	}

	.record-tags {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 6rpx;
	}

	.record-tag {
		padding: 4rpx 12rpx;
		border-radius: 999rpx;
		font-size: 20rpx;
		font-weight: 600;
		white-space: nowrap;
	}

	.min-tag {
		background: rgba(255, 149, 0, 0.12);
		color: #FF9500;
	}

	.max-tag {
		background: rgba(255, 59, 48, 0.12);
		color: #FF3B30;
	}

	.latest-tag {
		background: rgba(52, 199, 89, 0.12);
		color: #34C759;
	}

	.record-date {
		font-size: 22rpx;
		color: #8E8E93;
	}

	.more-btn {
		position: relative;
		z-index: 2;
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		background: #F2F2F7;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-left: 2rpx;
		flex-shrink: 0;
		border: 1rpx solid rgba(60, 60, 67, 0.08);
		transition: background-color 0.14s ease;
	}

	.more-btn.menu-open {
		z-index: 13;
		background: #E9E9EF;
	}

	.more-icon {
		font-size: 26rpx;
		color: #8E8E93;
		line-height: 1;
		letter-spacing: -3rpx;
	}

	.action-menu {
		position: absolute;
		right: 0;
		top: 56rpx;
		z-index: 14;
		background: #fff;
		border-radius: 18rpx;
		box-shadow: 0 16rpx 36rpx rgba(15, 23, 42, 0.12);
		overflow: hidden;
		min-width: 160rpx;
		padding: 8rpx 0;
		opacity: 0;
		pointer-events: none;
		transform: translate3d(0, -10rpx, 0);
		transform-origin: top right;
		transition: opacity 0.14s cubic-bezier(0.2, 0.8, 0.2, 1), transform 0.14s cubic-bezier(0.2, 0.8, 0.2, 1);
		will-change: opacity, transform;
		backface-visibility: hidden;
	}

	.action-menu.visible {
		opacity: 1;
		pointer-events: auto;
		transform: translate3d(0, 0, 0);
	}

	.action-menu.menu-up {
		top: auto;
		bottom: 56rpx;
		transform-origin: bottom right;
	}

	.menu-item {
		display: flex;
		align-items: center;
		gap: 12rpx;
		padding: 24rpx 24rpx;
		font-size: 28rpx;
		color: #333;
		white-space: nowrap;
	}

	.menu-item:active {
		background: #F8F8F8;
	}

	.menu-item-delete {
		color: #F44;
	}

	.menu-icon {
		font-size: 32rpx;
	}

	.remark-row {
		margin: 0 22rpx 20rpx;
		padding: 14rpx 0 0;
		border-top: 1rpx solid #F2F2F7;
	}

	.remark-text {
		font-size: 24rpx;
		line-height: 1.6;
		color: #6D6D72;
	}

	/* 底部按钮 */
	.bottom-actions {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 20;
		padding: 16rpx 20rpx calc(16rpx + env(safe-area-inset-bottom));
		background: #fff;
		border-top: 1rpx solid #F0F0F0;
	}

	.primary-btn {
		width: 100%;
		height: 88rpx;
		border-radius: 20rpx;
		border: none;
		background: linear-gradient(135deg, #00C853 0%, #00E676 100%);
		color: #fff;
		font-size: 30rpx;
		font-weight: bold;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		box-shadow: 0 8rpx 24rpx rgba(0, 200, 83, 0.3);
	}

	.btn-icon {
		font-size: 32rpx;
		line-height: 1;
	}

	.btn-hover {
		opacity: 0.9;
		transform: scale(0.98);
	}
</style>
