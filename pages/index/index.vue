<template>
	<view class="container" :class="{ 'has-data': vegetableList.length > 0 }" :style="pageTopPaddingStyle">
		<custom-nav :statusBarHeight="statusBarHeight" title="菜场情报局" :titleSize="36" :letterSpacing="2" :titleMaxWidth="520" />

		<!-- 顶部区域 -->
		<view class="top-bar">
			<view class="slogan-poster">
				<view class="poster-copy">
					<view class="poster-title">比价买菜</view>
					<view class="poster-subtitle">省心省钱，常买菜价一眼看清</view>
				</view>
				<view class="poster-aside">
					<view class="poster-badge">比价</view>
					<view class="poster-badge poster-badge-light">买菜</view>
				</view>
			</view>
		</view>

		<!-- 统计栏 -->
		<view v-if="vegetableList.length > 0" class="stats-bar">
			<view class="stats-item">
				<text class="stats-label">累计支出</text>
				<view class="stats-value-wrap">
					<text class="stats-unit">¥</text>
					<text class="stats-value">{{ formatPrice(stats.totalAmount) }}</text>
				</view>
			</view>
			<view class="stats-divider"></view>
			<view class="stats-item">
				<text class="stats-label">记录次数</text>
				<view class="stats-value-wrap">
					<text class="stats-value">{{ stats.totalCount }}</text>
					<text class="stats-unit">次</text>
				</view>
			</view>
		</view>

		<!-- 空状态 -->
		<view v-if="!vegetableList.length && !loading" class="empty-state">
			<text class="empty-emoji">🥗</text>
			<text class="empty-text">开始记录你的菜价吧</text>
			<text class="empty-hint">点击下方按钮添加第一条记录</text>
		</view>

		<!-- 菜价列表 -->
		<view v-else class="list">
			<view
				v-for="item in vegetableList"
				:key="item.vegetable_id"
				class="price-card"
				@click="goDetail(item)"
			>
				<view class="card-left">
					<view class="veg-icon-wrap">
						<view class="veg-icon">{{ getCategoryEmoji(item.category) }}</view>
						<view class="record-badge">{{ item.recordCount }}</view>
					</view>
					<view class="veg-info">
						<text class="vegetable-name">{{ item.name }}</text>
						<view class="meta-row">
							<text v-if="showMarketName(item)" class="market-name">{{ item.marketName }}</text>
							<text v-if="item.location && showMarketName(item)" class="location-dot">·</text>
							<text v-if="item.location" class="location-text">{{ item.location }}</text>
						</view>
					</view>
				</view>
				<view class="card-right">
					<view class="summary-card">
						<view class="summary-grid">
							<view class="summary-item">
								<text class="summary-label">最低</text>
								<text class="summary-value summary-value-primary">¥{{ formatPrice(item.minPrice) }}</text>
							</view>
							<view class="summary-item">
								<text class="summary-label">最高</text>
								<text class="summary-value">¥{{ formatPrice(item.maxPrice) }}</text>
							</view>
							<view class="summary-item">
								<text class="summary-label">均价</text>
								<text class="summary-value">¥{{ formatPrice(item.avgPrice) }}</text>
							</view>
							<view class="summary-item">
								<text class="summary-label">总价</text>
								<text class="summary-value">¥{{ formatPrice(item.totalAmount) }}</text>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 加载状态 -->
		<view v-if="loading" class="loading">
			<text>加载中...</text>
		</view>

		<!-- 底部添加按钮 -->
		<view class="add-button" @click="openAddModal">
			<text class="add-icon">+</text>
			<text class="add-text">记菜价</text>
		</view>

		<!-- 背景装饰 -->
		<view class="bg-decoration">
			<view class="bg-circle bg-circle-1"></view>
			<view class="bg-circle bg-circle-2"></view>
			<view class="bg-circle bg-circle-3"></view>
		</view>

		<!-- 添加价格弹窗组件 -->
		<add-price-modal
			:show="showAddModal"
			title="记菜价"
			submitText="保存"
			:marketList="marketList"
			@close="closeModal"
			@submit="handleSubmit"
		/>
	</view>
</template>

<script>
import AddPriceModal from '@/components/add-price-modal/add-price-modal.vue';
import CustomNav from '@/components/custom-nav/custom-nav.vue';
import loginManager from '@/common/login.js';
import pageMixin from '@/common/page.js';
import uiHelper from '@/common/ui.js';

export default {
	mixins: [pageMixin],
	components: {
		AddPriceModal: AddPriceModal,
		CustomNav: CustomNav
	},
	data: function() {
		return {
			vegetableList: [],
			loading: false,
			priceRecordObj: null,
			showAddModal: false,
			marketList: [],
			hasLoaded: false,
			stats: {
				totalAmount: 0,
				totalCount: 0
			}
		}
	},
	onLoad: function() {
		this.initCloudObject();
	},
	onShow: function() {
		if (this.hasLoaded) {
			return;
		}
		this.loadData();
	},
	onPullDownRefresh: function() {
		// 如果弹窗打开，不执行下拉刷新
		if (this.showAddModal) {
			uni.stopPullDownRefresh();
			return;
		}
		var self = this;
		self.loadData().then(function() {
			uni.stopPullDownRefresh();
		});
	},
	methods: {
		initCloudObject: function() {
			var self = this;
			self.priceRecordObj = loginManager.getPriceRecordObj();
		},

		loadData: function() {
			var self = this;
			self.loading = true;

			// 使用登录管理包装云函数调用
			var promise = loginManager.callWithLogin(function() {
				return self.priceRecordObj.get_list();
			});

			promise.then(function(res) {
				if (res.errCode === 0) {
					self.vegetableList = res.data.list;
					self.marketList = self.collectMarketList(res.data.list);
					if (res.data.stats) {
						self.stats = res.data.stats;
					}
					self.hasLoaded = true;
				} else {
					uni.showToast({
						title: res.errMsg || '加载失败',
						icon: 'none'
					});
				}
			});

			promise.catch(function(e) {
				console.log('Error:', e);
				uni.showToast({
					title: e.errMsg || e.message || '加载失败',
					icon: 'none'
				});
			});

			promise.finally(function() {
				self.loading = false;
			});

			return promise;
		},

		goDetail: function(item) {
			uni.navigateTo({
				url: '/pages/detail/detail?vegetable_name=' + encodeURIComponent(item.name)
			});
		},

		closeModal: function() {
			this.showAddModal = false;
		},

		collectMarketList: function(list) {
			var markets = {};
			for (var i = 0; i < list.length; i++) {
				if (list[i].marketName) {
					markets[list[i].marketName] = true;
				}
			}
			return Object.keys(markets);
		},

		upsertVegetableSummary: function(summary, totalStats) {
			if (!summary) {
				if (totalStats) {
					this.stats = totalStats;
				}
				return;
			}
			var list = this.vegetableList.slice();
			var nextItem = {
				vegetable_id: summary.vegetable_id || '',
				name: summary.name,
				minPrice: summary.minPrice,
				maxPrice: summary.maxPrice,
				avgPrice: summary.avgPrice,
				totalAmount: summary.totalAmount,
				latestTime: summary.latestTime,
				marketName: summary.marketName || '',
				location: summary.location || '',
				category: summary.category || '其他',
				recordCount: summary.recordCount || 0
			};
			var index = -1;
			for (var i = 0; i < list.length; i++) {
				if (list[i].name === nextItem.name) {
					index = i;
					break;
				}
			}
			if (index > -1) {
				list.splice(index, 1, nextItem);
			} else {
				list.push(nextItem);
			}
			list.sort(function(a, b) {
				return new Date(b.latestTime).getTime() - new Date(a.latestTime).getTime();
			});
			this.vegetableList = list;
			this.marketList = this.collectMarketList(list);
			if (totalStats) {
				this.stats = totalStats;
			}
			this.hasLoaded = true;
		},

		openAddModal: function() {
			this.showAddModal = true;
			uni.stopPullDownRefresh();
		},

		handleSubmit: function(formData) {
			var self = this;

			uni.showLoading({
				title: '保存中...'
			});

			loginManager.callWithLogin(function() {
				return self.priceRecordObj.add(formData);
			}).then(function(res) {
				if (res.errCode === 0) {
					uni.showToast({
						title: '添加成功',
						icon: 'success'
					});
					self.closeModal();
					var data = res.data;
		self.upsertVegetableSummary(data && data.summary ? data.summary : null, data && data.totalStats ? data.totalStats : null);
				} else {
					uni.showToast({
						title: res.errMsg || '保存失败',
						icon: 'none'
					});
				}
			}).catch(function(e) {
				console.log('Error:', e);
				uni.showToast({
					title: e.errMsg || '保存失败',
					icon: 'none'
				});
			}).finally(function() {
				uni.hideLoading();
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

		formatPrice: function(price) {
			return uiHelper.formatPrice(price);
		},

		showMarketName: function(item) {
			return item.marketName && item.marketName !== '未命名菜市场';
		}
	},
	// 分享给好友
	onShareAppMessage: function() {
		return {
			title: '菜场情报局 - 记录菜价，省钱买菜',
			path: '/pages/index/index',
			imageUrl: ''
		};
	},
	// 分享到朋友圈
	onShareTimeline: function() {
		return {
			title: '菜场情报局 - 记录菜价，省钱买菜',
			query: '',
			imageUrl: ''
		};
	}
}
</script>

<style>
/* page 背景需要在非 scoped 样式中设置 */
page {
	background: linear-gradient(180deg, #F0FDF4 0%, #FFF8F0 100%);
}
</style>

<style scoped>
/* 容器 */
.container {
	min-height: 100vh;
	background: transparent;
	position: relative;
	overflow-x: hidden;
	padding-top: 140rpx;
}

/* 有数据时，高度自适应内容，不强制占满屏幕 */
.container.has-data {
	min-height: auto;
	height: auto;
}

/* 没有数据时，禁止滚动 */
.container:not(.has-data) {
	min-height: 0;
	height: 100vh;
	overflow: hidden;
	box-sizing: border-box;
	padding-top: 140rpx;
}

/* 背景装饰 - 覆盖整个视口 */
.bg-decoration {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	height: 100vh;
	pointer-events: none;
	z-index: 0;
	overflow: hidden;
}

.bg-circle {
	position: absolute;
	border-radius: 50%;
	opacity: 0.6;
}

.bg-circle-1 {
	width: 400rpx;
	height: 400rpx;
	background: linear-gradient(135deg, #69F0AE 0%, #00E676 100%);
	top: -100rpx;
	right: -100rpx;
	filter: blur(80rpx);
}

.bg-circle-2 {
	width: 300rpx;
	height: 300rpx;
	background: linear-gradient(135deg, #FFD600 0%, #FFAB00 100%);
	bottom: 200rpx;
	left: -80rpx;
	filter: blur(60rpx);
	opacity: 0.4;
}

.bg-circle-3 {
	width: 200rpx;
	height: 200rpx;
	background: linear-gradient(135deg, #FF6D00 0%, #FF9100 100%);
	bottom: 400rpx;
	right: -50rpx;
	filter: blur(50rpx);
	opacity: 0.3;
}

/* 顶栏 */
.top-bar {
	position: relative;
	z-index: 1;
	padding: 24rpx 30rpx 12rpx;
}

/* 统计栏 */
.stats-bar {
	position: relative;
	z-index: 1;
	margin: 0 30rpx 20rpx;
	padding: 30rpx;
	background: #fff;
	border-radius: 28rpx;
	display: flex;
	align-items: center;
	box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.04);
}

.stats-item {
	flex: 1;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8rpx;
}

.stats-label {
	font-size: 24rpx;
	color: #666;
}

.stats-value-wrap {
	display: flex;
	align-items: baseline;
	gap: 4rpx;
}

.stats-unit {
	font-size: 24rpx;
	color: #1f8f46;
	font-weight: 600;
}

.stats-value {
	font-size: 40rpx;
	color: #1f8f46;
	font-weight: 800;
	line-height: 1;
}

.stats-divider {
	width: 2rpx;
	height: 60rpx;
	background: #f0f0f0;
	margin: 0 20rpx;
}

/* 顶部提示条 */
.slogan-poster {
	width: 100%;
	box-sizing: border-box;
	padding: 24rpx 26rpx;
	background: linear-gradient(135deg, rgba(20, 83, 45, 0.94) 0%, rgba(34, 107, 63, 0.9) 100%);
	border-radius: 28rpx;
	position: relative;
	overflow: hidden;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 20rpx;
	box-shadow: 0 12rpx 30rpx rgba(25, 86, 49, 0.16);
}

.slogan-poster::before {
	content: '';
	position: absolute;
	width: 220rpx;
	height: 220rpx;
	top: -110rpx;
	right: -70rpx;
	background: radial-gradient(circle, rgba(255, 214, 0, 0.24) 0%, rgba(255, 214, 0, 0) 72%);
}

.slogan-poster::after {
	content: '';
	position: absolute;
	width: 180rpx;
	height: 180rpx;
	bottom: -100rpx;
	left: -40rpx;
	background: radial-gradient(circle, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 72%);
}

.poster-copy {
	position: relative;
	z-index: 1;
	flex: 1;
	min-width: 0;
}

.poster-title {
	font-size: 42rpx;
	font-weight: 800;
	color: #ffffff;
	letter-spacing: 2rpx;
	line-height: 1.1;
}

.poster-subtitle {
	font-size: 22rpx;
	line-height: 1.5;
	color: rgba(255, 255, 255, 0.72);
	margin-top: 8rpx;
}

.poster-aside {
	position: relative;
	z-index: 1;
	display: flex;
	flex-direction: column;
	align-items: flex-end;
	gap: 6rpx;
	flex-shrink: 0;
	opacity: 0.88;
}

.poster-badge {
	min-width: 0;
	padding: 0;
	border-radius: 0;
	font-size: 24rpx;
	font-weight: 700;
	text-align: center;
	letter-spacing: 6rpx;
	line-height: 1.2;
	color: rgba(255, 248, 220, 0.62);
	background: transparent;
	border: 0;
}

.poster-badge-light {
	color: rgba(220, 252, 231, 0.88);
}

/* 空状态 */
.empty-state {
	position: relative;
	z-index: 1;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 180rpx;
}

.empty-emoji {
	font-size: 160rpx;
	margin-bottom: 30rpx;
}

.empty-text {
	font-size: 36rpx;
	font-weight: bold;
	color: #333;
	margin-bottom: 16rpx;
}

.empty-hint {
	font-size: 28rpx;
	color: #999;
}

/* 列表 */
.list {
	position: relative;
	z-index: 1;
	padding: 0 30rpx 160rpx 30rpx;
	display: flex;
	flex-direction: column;
	gap: 20rpx;
	background: transparent;
}

.price-card {
	background: #fff;
	border-radius: 24rpx;
	padding: 24rpx;
	display: flex;
	align-items: center;
	gap: 20rpx;
	position: relative;
	box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.06);
	transition: all 0.3s ease;
}

.price-card:active {
	transform: scale(0.98);
	box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.08);
}

.card-left {
	display: flex;
	align-items: center;
	gap: 20rpx;
	flex: 1;
	min-width: 0;
}

.veg-icon-wrap {
	position: relative;
	flex-shrink: 0;
}

.veg-icon {
	width: 90rpx;
	height: 90rpx;
	background: linear-gradient(135deg, #F0FDF4 0%, #E8F5E9 100%);
	border-radius: 20rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 48rpx;
	flex-shrink: 0;
}

.veg-info {
	flex: 1;
	min-width: 0;
}

.vegetable-name {
	font-size: 34rpx;
	font-weight: bold;
	color: #333;
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
	line-clamp: 2;
	margin-bottom: 10rpx;
	overflow: hidden;
	text-overflow: ellipsis;
	line-height: 1.3;
	word-break: break-all;
}

.meta-row {
	display: flex;
	align-items: center;
	gap: 8rpx;
}

.market-name {
	font-size: 24rpx;
	color: #666;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.location-dot {
	font-size: 24rpx;
	color: #CCC;
}

.location-text {
	font-size: 24rpx;
	color: #00C853;
}

.card-right {
	display: flex;
	flex-direction: column;
	align-items: flex-end;
	flex-shrink: 0;
	width: 250rpx;
}

/* 汇总卡片 */
.summary-card {
	position: relative;
	padding: 0;
	box-sizing: border-box;
	width: 100%;
}

.summary-grid {
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.summary-item {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 12rpx;
	padding: 0;
}

.summary-label {
	font-size: 19rpx;
	color: #7a857c;
	line-height: 1.2;
	flex-shrink: 0;
}

.summary-value {
	font-size: 24rpx;
	color: #243127;
	font-weight: 600;
	line-height: 1.2;
	white-space: nowrap;
	text-align: right;
}

.summary-value-primary {
	font-size: 26rpx;
	color: #1f8f46;
}

.record-badge {
	position: absolute;
	top: -10rpx;
	right: -10rpx;
	background: linear-gradient(135deg, #F0FDF4 0%, #E8F5E9 100%);
	border-radius: 16rpx;
	padding: 6rpx 12rpx;
	font-size: 20rpx;
	color: #00C853;
	font-weight: 500;
	border: 2rpx solid #fff;
	box-shadow: 0 4rpx 12rpx rgba(0, 200, 83, 0.16);
}

/* 加载状态 */
.loading {
	text-align: center;
	padding: 100rpx 0;
	color: #999;
	position: relative;
	z-index: 1;
}

/* 底部添加按钮 */
.add-button {
	position: fixed;
	bottom: 30rpx;
	left: 50%;
	transform: translateX(-50%);
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	width: 120rpx;
	height: 120rpx;
	background: linear-gradient(135deg, #00C853 0%, #00E676 100%);
	border-radius: 50%;
	box-shadow: 0 12rpx 40rpx rgba(0, 200, 83, 0.5);
	z-index: 100;
	transition: all 0.3s ease;
}

.add-button:active {
	transform: translateX(-50%) scale(0.95);
	box-shadow: 0 8rpx 30rpx rgba(0, 200, 83, 0.4);
}

.add-icon {
	font-size: 56rpx;
	color: #fff;
	line-height: 1;
	margin-bottom: 4rpx;
	font-weight: 300;
}

.add-text {
	font-size: 22rpx;
	color: #fff;
	font-weight: bold;
}
</style>
