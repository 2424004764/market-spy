<template>
	<view class="container">
		<!-- 空状态 -->
		<view v-if="!vegetableList.length && !loading" class="empty-state">
			<image class="empty-icon" src="/static/logo.png" mode="aspectFit"></image>
			<text class="empty-text">还没有记录菜价哦</text>
			<text class="empty-hint">点击下方按钮添加第一条</text>
		</view>

		<!-- 菜价列表 -->
		<view v-else class="list">
			<view
				v-for="item in vegetableList"
				:key="item.vegetable_id"
				class="price-card"
				@click="goDetail(item)"
			>
				<view class="card-header">
					<text class="vegetable-name">{{ item.name }}</text>
					<view class="tag-group">
						<text v-if="item.location" class="location-tag">{{ item.location }}</text>
					</view>
				</view>
				<view class="card-body">
					<view class="price-info">
						<text class="price-label">最低价</text>
						<text class="price-value">¥{{ item.minPrice.toFixed(2) }}</text>
					</view>
					<view class="market-info">
						<text class="market-name">{{ item.marketName }}</text>
						<text class="record-count">共{{ item.recordCount }}条记录</text>
					</view>
				</view>
				<view class="card-arrow">
					<text class="arrow">›</text>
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

		<!-- 添加记录弹窗 -->
		<view v-if="showAddModal" class="modal-mask" @click="closeModal" @touchmove.stop>
			<view class="modal-content" @click.stop>
				<view class="modal-header">
					<text class="modal-title">记菜价</text>
					<text class="modal-close" @click="closeModal">关闭</text>
				</view>

				<scroll-view class="form-scroll" scroll-y>
					<view class="form">
						<!-- 菜名选择 -->
						<view class="form-item">
							<text class="label">菜名</text>
							<view class="input-with-btn">
								<input
									v-model="formData.vegetable_name"
									placeholder="请输入菜名"
									class="input"
									placeholder-class="input-placeholder"
									:adjust-position="true"
								/>
								<button class="select-btn" @click="openVegetablePicker">选择</button>
							</view>
						</view>

						<!-- 价格输入 -->
						<view class="form-item">
							<text class="label">价格（元）</text>
							<input
								v-model.number="formData.price"
								type="digit"
								placeholder="请输入价格"
								class="input"
								placeholder-class="input-placeholder"
								:adjust-position="true"
							/>
						</view>

						<!-- 菜市场名称 -->
						<view class="form-item">
							<text class="label">菜市场/超市（可选）</text>
							<view class="input-with-btn">
								<input
									v-model="formData.market_name"
									placeholder="请输入菜市场名称"
									class="input market-input"
									placeholder-class="input-placeholder"
									:adjust-position="true"
								/>
								<button v-if="marketList.length > 0" class="select-btn" @click="showMarketPicker = true">选择</button>
							</view>
						</view>

						<!-- 地理位置选择 -->
						<view class="form-item">
							<text class="label">位置（可选）</text>
							<picker
								mode="region"
								:value="regionValue"
								@change="onRegionChange"
							>
								<view class="input-wrapper">
									<text
										v-if="locationText"
										class="input"
									>{{ locationText }}</text>
									<text v-else class="input-placeholder">选择省市区</text>
									<text class="arrow">›</text>
								</view>
							</picker>
						</view>

						<!-- 提交按钮 -->
						<button class="submit-btn" @click="submit">保存</button>
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 菜名选择弹窗（独立，不在modal内） -->
		<view v-if="showPicker" class="picker-overlay-fixed" @click="showPicker = false">
			<view class="picker-content" @click.stop>
				<view class="picker-header">
					<text class="picker-title">选择菜名</text>
					<text class="picker-close" @click.stop="showPicker = false">关闭</text>
				</view>

				<!-- 搜索框 -->
				<input
					v-model="searchKeyword"
					placeholder="搜索菜名"
					class="search-input"
					placeholder-class="search-placeholder"
					:adjust-position="true"
					@click.stop
				/>

				<!-- 分类标签 -->
				<scroll-view class="category-tabs" scroll-x>
					<view
						v-for="cat in categories"
						:key="cat"
						class="category-tab"
						:class="{ active: selectedCategory === cat }"
						@click="selectCategory(cat)"
					>
						{{ cat }}
					</view>
				</scroll-view>

				<!-- 菜名列表 -->
				<scroll-view class="vegetable-list" scroll-y style="height: calc(70vh - 200rpx);">
					<view
						v-for="veg in filteredList"
						:key="veg"
						class="vegetable-item"
						@click="selectVegetable(veg)"
					>
						{{ veg }}
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 菜市场选择弹窗（独立，不在modal内） -->
		<view v-if="showMarketPicker" class="picker-overlay-fixed" @click="showMarketPicker = false">
			<view class="picker-content" @click.stop>
				<view class="picker-header">
					<text class="picker-title">选择菜市场/超市</text>
					<text class="picker-close" @click="showMarketPicker = false">关闭</text>
				</view>

				<!-- 菜市场列表 -->
				<scroll-view class="vegetable-list" scroll-y style="height: calc(70vh - 120rpx);">
					<view
						v-if="marketList.length === 0"
						class="empty-market"
					>
						暂无历史记录，请直接输入
					</view>
					<view
						v-for="market in marketList"
						:key="market"
						class="vegetable-item"
						@click="selectMarket(market)"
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
			vegetableList: [],
			loading: false,
			priceRecordObj: null,
			showAddModal: false,
			showPicker: false,
			showMarketPicker: false,
			searchKeyword: '',
			selectedCategory: '全部',
			categories: ['全部', '叶菜类', '根茎类', '瓜果类', '豆类', '葱姜蒜', '菌菇类'],
			presetVegetables: {
				'叶菜类': ['空心菜', '菠菜', '生菜', '油麦菜', '小白菜', '大白菜', '韭菜', '芹菜', '油菜', '香菜'],
				'根茎类': ['土豆', '红薯', '萝卜', '白萝卜', '胡萝卜', '莲藕', '山药', '芋头', '洋葱'],
				'瓜果类': ['黄瓜', '西红柿', '茄子', '南瓜', '冬瓜', '丝瓜', '苦瓜', '西葫芦', '青椒', '红椒'],
				'豆类': ['豆角', '四季豆', '毛豆', '豌豆', '蚕豆', '荷兰豆'],
				'葱姜蒜': ['葱', '姜', '蒜', '辣椒', '小米辣'],
				'菌菇类': ['香菇', '平菇', '金针菇', '木耳', '杏鲍菇']
			},
			filteredList: [],
			marketList: [],
			formData: {
				vegetable_id: '',
				vegetable_name: '',
				price: '',
				market_name: '',
				province: '',
				city: '',
				district: '',
				location_text: ''
			},
			regionValue: []
		}
	},
	computed: {
		locationText: function() {
			if (this.formData.province || this.formData.city || this.formData.district) {
				var parts = [this.formData.province, this.formData.city, this.formData.district];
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
	watch: {
		searchKeyword: function() {
			this.updateFilteredList();
		},
		selectedCategory: function() {
			this.updateFilteredList();
		}
	},
	onLoad: function() {
		this.initCloudObject();
	},
	onShow: function() {
		this.loadData();
	},
	onPullDownRefresh: function() {
		// 如果弹窗打开，不执行下拉刷新
		if (this.showAddModal || this.showPicker || this.showMarketPicker) {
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
			self.priceRecordObj = uniCloud.importObject('price-record');
		},

		loadData: function() {
			var self = this;
			self.loading = true;

			var promise = self.priceRecordObj.get_list();

			promise.then(function(res) {
				if (res.errCode === 0) {
					self.vegetableList = res.data.list;
					// 收集所有菜市场名称
					var markets = {};
					for (var i = 0; i < res.data.list.length; i++) {
						if (res.data.list[i].marketName) {
							markets[res.data.list[i].marketName] = true;
						}
					}
					self.marketList = Object.keys(markets);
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
					title: e.errMsg || '加载失败',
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
				url: '/pages/detail/detail?vegetable_id=' + item.vegetable_id + '&name=' + encodeURIComponent(item.name)
			});
		},

		closeModal: function() {
			this.showAddModal = false;
			this.resetForm();
		},

		openAddModal: function() {
			this.showAddModal = true;
			// 停止下拉刷新
			try {
				uni.stopPullDownRefresh();
			} catch(e) {}
		},

		resetForm: function() {
			this.formData = {
				vegetable_id: '',
				vegetable_name: '',
				price: '',
				market_name: '',
				province: '',
				city: '',
				district: '',
				location_text: ''
			};
			this.regionValue = [];
			this.searchKeyword = '';
			this.selectedCategory = '全部';
		},

		selectCategory: function(cat) {
			this.selectedCategory = cat;
			this.updateFilteredList();
		},

		openVegetablePicker: function() {
			this.selectedCategory = '全部';
			this.searchKeyword = '';
			this.updateFilteredList();
			this.showPicker = true;
			// 停止下拉刷新
			try {
				uni.stopPullDownRefresh();
			} catch(e) {}
		},

		updateFilteredList: function() {
			var list = [];
			var self = this;

			if (self.selectedCategory === '全部') {
				var keys = Object.keys(self.presetVegetables);
				for (var i = 0; i < keys.length; i++) {
					var items = self.presetVegetables[keys[i]];
					for (var j = 0; j < items.length; j++) {
						list.push(items[j]);
					}
				}
			} else {
				list = self.presetVegetables[self.selectedCategory] || [];
			}

			if (self.searchKeyword) {
				var filtered = [];
				for (var k = 0; k < list.length; k++) {
					if (list[k].indexOf(self.searchKeyword) >= 0) {
						filtered.push(list[k]);
					}
				}
				list = filtered;
			}

			self.filteredList = list;
		},

		onRegionChange: function(e) {
			this.regionValue = e.detail.value;
			this.formData.province = e.detail.value[0];
			this.formData.city = e.detail.value[1];
			this.formData.district = e.detail.value[2];
		},

		selectVegetable: function(name) {
			this.formData.vegetable_name = name;
			this.showPicker = false;
		},

		submit: function() {
			var self = this;

			// 表单验证
			if (!self.formData.vegetable_name.trim()) {
				uni.showToast({
					title: '请输入菜名',
					icon: 'none'
				});
				return;
			}

			if (!self.formData.price || self.formData.price <= 0) {
				uni.showToast({
					title: '请输入有效价格',
					icon: 'none'
				});
				return;
			}

			// 菜市场非必填，如果为空则使用默认值
			if (!self.formData.market_name.trim()) {
				self.formData.market_name = '未命名菜市场';
			}

			// 组装位置文本
			self.formData.location_text = self.locationText;

			uni.showLoading({
				title: '保存中...'
			});

			self.priceRecordObj.add(self.formData).then(function(res) {
				if (res.errCode === 0) {
					uni.showToast({
						title: '添加成功',
						icon: 'success'
					});
					self.closeModal();
					self.loadData();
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

		selectMarket: function(name) {
			this.formData.market_name = name;
			this.showMarketPicker = false;
		}
	}
}
</script>

<style scoped>
.container {
	min-height: 100vh;
	background-color: #F5F5F5;
	padding: 20rpx;
}

.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;
}

.empty-icon {
	width: 200rpx;
	height: 200rpx;
	opacity: 0.3;
	margin-bottom: 40rpx;
}

.empty-text {
	font-size: 32rpx;
	color: #999;
	margin-bottom: 20rpx;
}

.empty-hint {
	font-size: 28rpx;
	color: #BBB;
}

.list {
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}

.price-card {
	background-color: #fff;
	border-radius: 16rpx;
	padding: 30rpx;
	display: flex;
	flex-direction: column;
	position: relative;
	box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.card-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 20rpx;
}

.vegetable-name {
	font-size: 36rpx;
	font-weight: bold;
	color: #333;
}

.tag-group {
	display: flex;
	gap: 10rpx;
}

.location-tag {
	font-size: 22rpx;
	color: #4CAF50;
	background-color: #E8F5E9;
	padding: 8rpx 16rpx;
	border-radius: 8rpx;
}

.card-body {
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.price-info {
	display: flex;
	flex-direction: column;
}

.price-label {
	font-size: 24rpx;
	color: #999;
	margin-bottom: 8rpx;
}

.price-value {
	font-size: 48rpx;
	font-weight: bold;
	color: #FF5722;
}

.market-info {
	display: flex;
	flex-direction: column;
	align-items: flex-end;
}

.market-name {
	font-size: 28rpx;
	color: #666;
	margin-bottom: 8rpx;
}

.record-count {
	font-size: 24rpx;
	color: #999;
}

.card-arrow {
	position: absolute;
	right: 30rpx;
	top: 50%;
	transform: translateY(-50%);
}

.arrow {
	font-size: 60rpx;
	color: #DDD;
	font-weight: 300;
}

.loading {
	text-align: center;
	padding: 40rpx;
	color: #999;
}

/* 底部添加按钮 */
.add-button {
	position: fixed;
	bottom: 40rpx;
	left: 50%;
	transform: translateX(-50%);
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	width: 120rpx;
	height: 120rpx;
	background: linear-gradient(135deg, #4CAF50 0%, #45A049 100%);
	border-radius: 50%;
	box-shadow: 0 8rpx 24rpx rgba(76, 175, 80, 0.4);
	z-index: 100;
}

.add-icon {
	font-size: 48rpx;
	color: #fff;
	line-height: 1;
	margin-bottom: 4rpx;
}

.add-text {
	font-size: 22rpx;
	color: #fff;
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
	max-height: 85vh;
	background-color: #fff;
	border-radius: 32rpx 32rpx 0 0;
	display: flex;
	flex-direction: column;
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

/* 表单 */
.form-scroll {
	max-height: calc(85vh - 120rpx);
}

.form {
	padding: 30rpx;
}

.form-item {
	margin-bottom: 40rpx;
}

.form-item:last-child {
	margin-bottom: 0;
}

.label {
	display: block;
	font-size: 28rpx;
	color: #666;
	margin-bottom: 16rpx;
}

.input {
	width: 100%;
	height: 80rpx;
	background-color: #F5F5F5;
	border-radius: 8rpx;
	padding: 0 20rpx;
	font-size: 30rpx;
	color: #333;
	box-sizing: border-box;
}

.input-placeholder {
	color: #999;
}

.input-wrapper {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 80rpx;
	background-color: #F5F5F5;
	border-radius: 8rpx;
	padding: 0 20rpx;
}

.input-wrapper .input {
	flex: 1;
	background-color: transparent;
	padding: 0;
}

.market-input {
	flex: 1;
	background-color: #F5F5F5;
}

.input-with-btn {
	display: flex;
	align-items: center;
	gap: 16rpx;
}

.input-with-btn .input {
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

.arrow {
	font-size: 40rpx;
	color: #999;
	font-weight: 300;
	transform: rotate(90deg);
}

.submit-btn {
	height: 88rpx;
	background-color: #4CAF50;
	color: #fff;
	font-size: 32rpx;
	border-radius: 44rpx;
	border: none;
}

/* 菜名选择弹窗 */
.picker-overlay {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 2000;
	display: flex;
	align-items: flex-end;
}

/* 独立固定定位的弹窗（不受modal影响） */
.picker-overlay-fixed {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 3000;
	display: flex;
	align-items: flex-end;
}

.picker-content {
	width: 100%;
	height: 70vh;
	background-color: #fff;
	border-radius: 32rpx 32rpx 0 0;
	display: flex;
	flex-direction: column;
	overflow: hidden;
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

.search-input {
	margin: 20rpx 30rpx;
	height: 70rpx;
	background-color: #F5F5F5;
	border-radius: 35rpx;
	padding: 0 30rpx;
	font-size: 28rpx;
}

.search-placeholder {
	color: #999;
}

.category-tabs {
	display: flex;
	white-space: nowrap;
	padding: 20rpx 30rpx;
	border-bottom: 1rpx solid #EEE;
}

.category-tab {
	display: inline-block;
	padding: 12rpx 24rpx;
	margin-right: 20rpx;
	font-size: 26rpx;
	color: #666;
	background-color: #F5F5F5;
	border-radius: 20rpx;
}

.category-tab.active {
	background-color: #4CAF50;
	color: #fff;
}

.vegetable-list {
	height: 0;
	flex: 1;
	padding: 20rpx 30rpx;
	overflow-y: auto;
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
