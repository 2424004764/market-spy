<template>
	<view class="container">
		<view class="form">
			<!-- 菜名选择 -->
			<view class="form-item">
				<text class="label">菜名</text>
				<view class="input-wrapper" @click="showPicker">
					<input
						v-model="formData.vegetable_name"
						placeholder="选择或输入菜名"
						class="input"
						placeholder-class="input-placeholder"
					/>
					<text class="arrow">›</text>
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
				/>
			</view>

			<!-- 菜市场名称 -->
			<view class="form-item">
				<text class="label">菜市场/超市</text>
				<input
					v-model="formData.market_name"
					placeholder="如：新华菜市场、沃尔玛"
					class="input"
					placeholder-class="input-placeholder"
				/>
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

		<!-- 菜名选择弹窗 -->
		<view v-if="showVegetablePicker" class="picker-mask" @click="showVegetablePicker = false">
			<view class="picker-content" @click.stop>
				<view class="picker-header">
					<text class="picker-title">选择菜名</text>
					<text class="picker-close" @click="hidePicker">关闭</text>
				</view>

				<!-- 搜索框 -->
				<input
					v-model="searchKeyword"
					placeholder="搜索菜名"
					class="search-input"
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
				<scroll-view class="vegetable-list" scroll-y>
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
	</view>
</template>

<script>
export default {
	data: function() {
		return {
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
			regionValue: [],
			showVegetablePicker: false,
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
			filteredList: []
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
	methods: {
		showPicker: function() {
			this.showVegetablePicker = true;
			this.updateFilteredList();
		},
		hidePicker: function() {
			this.showVegetablePicker = false;
		},
		selectCategory: function(cat) {
			this.selectedCategory = cat;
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
			this.showVegetablePicker = false;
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

			if (!self.formData.market_name.trim()) {
				uni.showToast({
					title: '请输入菜市场/超市名称',
					icon: 'none'
				});
				return;
			}

			// 组装位置文本
			self.formData.location_text = self.locationText;

			uni.showLoading({
				title: '保存中...'
			});

			var priceRecordObj = uniCloud.importObject('price-record');
			priceRecordObj.add(self.formData).then(function(res) {
				if (res.errCode === 0) {
					uni.showToast({
						title: res.errMsg || (res.data.isUpdate ? '更新成功' : '添加成功'),
						icon: 'success'
					});

					setTimeout(function() {
						uni.navigateBack();
					}, 1500);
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

.form {
	background-color: #fff;
	border-radius: 16rpx;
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

.arrow {
	font-size: 40rpx;
	color: #999;
	font-weight: 300;
	transform: rotate(90deg);
}

.submit-btn {
	margin-top: 60rpx;
	height: 88rpx;
	background-color: #4CAF50;
	color: #fff;
	font-size: 32rpx;
	border-radius: 44rpx;
	border: none;
}

/* 弹窗样式 */
.picker-mask {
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

.picker-content {
	width: 100%;
	max-height: 80vh;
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

.search-input {
	margin: 20rpx 30rpx;
	height: 70rpx;
	background-color: #F5F5F5;
	border-radius: 35rpx;
	padding: 0 30rpx;
	font-size: 28rpx;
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
</style>
