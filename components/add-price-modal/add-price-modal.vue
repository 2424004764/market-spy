<template>
	<view>
		<!-- 添加记录弹窗 -->
		<view v-if="show" class="modal-mask" @click="handleClose" @touchmove.stop>
			<view class="modal-content" @click.stop>
				<view class="modal-header">
					<text class="modal-title">{{ title }}</text>
					<text class="modal-close" @click="handleClose">关闭</text>
				</view>

				<!-- 表单滚动区域 -->
				<scroll-view class="modal-form-scroll" scroll-y>
					<view class="form">
						<!-- 菜名选择（仅首页显示，详情页菜名固定） -->
						<view v-if="!vegetableName" class="form-item">
							<text class="label">菜名</text>
							<view class="input-with-btn">
								<input
									v-model="formData.vegetable_name"
									placeholder="请输入菜名"
									class="input"
									placeholder-class="input-placeholder"
									maxlength="20"
									:adjust-position="true"
								/>
								<button class="select-btn" @click="openVegetablePicker">快捷选择</button>
							</view>
						</view>

						<!-- 菜名显示（详情页模式，禁用） -->
						<view v-else class="form-item">
							<text class="label">菜名</text>
							<input v-model="formData.vegetable_name" disabled class="input disabled" />
						</view>

						<!-- 分类选择 -->
						<view class="form-item">
							<text class="label">分类</text>
							<scroll-view class="category-tabs category-tabs-inline" scroll-x>
								<view class="category-tabs-content">
									<view
										v-for="cat in itemCategories"
										:key="'selected-' + cat"
										class="category-tab"
										:class="{ active: formData.category === cat }"
										@click="selectItemCategory(cat)"
									>
										{{ cat }}
									</view>
								</view>
							</scroll-view>
						</view>

						<!-- 价格输入 -->
						<view class="form-item">
							<text class="label">单价（元/斤）</text>
							<input
								v-model="formData.price"
								type="digit"
								placeholder="请输入每斤的价格"
								class="input"
								placeholder-class="input-placeholder"
								maxlength="10"
								:adjust-position="true"
								@input="onPriceInput"
								@blur="onPriceBlur"
							/>
						</view>

						<!-- 总价（可选） -->
						<view class="form-item">
							<text class="label">本次总价（元）</text>
							<input
								v-model="formData.total_amount"
								type="digit"
								placeholder="本次买菜总共花了多少钱"
								class="input"
								placeholder-class="input-placeholder"
								maxlength="12"
								:adjust-position="true"
								@blur="onTotalAmountBlur"
							/>
						</view>

						<!-- 更多选项 -->
						<view class="more-section">
							<view class="more-header" @click="showMoreOptions = !showMoreOptions">
								<text class="more-title">更多选项</text>
								<text class="more-arrow" :class="{ expanded: showMoreOptions }">▼</text>
							</view>

							<view class="more-content" :class="{ show: showMoreOptions }">
								<!-- 菜市场名称 -->
								<view class="form-item">
									<text class="label">菜市场/超市（可选）</text>
									<view class="input-with-btn">
										<input
											v-model="formData.market_name"
											placeholder="请输入菜市场名称"
											class="input market-input"
											placeholder-class="input-placeholder"
											maxlength="30"
											:adjust-position="true"
										/>
										<button v-if="marketList.length > 0" class="select-btn" @click="openMarketPicker">选择</button>
									</view>
								</view>

								<!-- 备注（可选） -->
								<view class="form-item">
									<text class="label">备注</text>
									<input
										v-model="formData.remark"
										placeholder="如：今天人好多、新鲜上市等"
										class="input"
										placeholder-class="input-placeholder"
										maxlength="50"
									/>
								</view>

								<!-- 地理位置选择 -->
								<view class="form-item">
									<text class="label">位置（可选）</text>
									<picker mode="region" :value="regionValue" @change="onRegionChange">
										<view class="input-wrapper">
											<text v-if="locationText" class="input">{{ locationText }}</text>
											<text v-else class="input-placeholder">选择省市区</text>
											<text class="arrow">›</text>
										</view>
									</picker>
								</view>
							</view>
						</view>
					</view>
				</scroll-view>

				<!-- 固定底部按钮 -->
				<view class="modal-footer">
					<button class="submit-btn" @click="handleSubmit">{{ submitText }}</button>
				</view>
			</view>
		</view>

		<!-- 菜名选择弹窗 -->
		<view v-if="showVegetablePicker" class="picker-overlay-fixed" @click="showVegetablePicker = false">
			<view class="picker-content" @click.stop>
				<view class="picker-header">
					<text class="picker-title">选择菜名</text>
					<text class="picker-close" @click.stop="showVegetablePicker = false">关闭</text>
				</view>

				<!-- 搜索框 -->
				<view class="search-input-wrapper">
					<input
						v-model="searchKeyword"
						placeholder="搜索菜名"
						class="input"
						placeholder-class="input-placeholder"
						:adjust-position="true"
						@click.stop
					/>
				</view>

				<!-- 分类标签 -->
				<scroll-view class="category-tabs" scroll-x>
					<view class="category-tabs-content">
						<view
							v-for="cat in categories"
							:key="cat"
							class="category-tab"
							:class="{ active: selectedCategory === cat }"
							@click="selectCategory(cat)"
						>
							{{ cat }}
						</view>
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

		<!-- 菜市场选择弹窗 -->
		<view v-if="showMarketPickerFlag" class="picker-overlay-fixed" @click="showMarketPickerFlag = false">
			<view class="picker-content" @click.stop>
				<view class="picker-header">
					<text class="picker-title">选择菜市场/超市</text>
					<text class="picker-close" @click="showMarketPickerFlag = false">关闭</text>
				</view>

				<!-- 菜市场列表 -->
				<scroll-view class="vegetable-list" scroll-y style="height: calc(70vh - 120rpx);">
					<view v-if="marketList.length === 0" class="empty-market">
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
	name: 'AddPriceModal',
	props: {
		show: {
			type: Boolean,
			default: false
		},
		title: {
			type: String,
			default: '记菜价'
		},
		submitText: {
			type: String,
			default: '保存'
		},
		vegetableName: {
			type: String,
			default: ''
		},
		defaultMarketName: {
			type: String,
			default: ''
		},
		initialFormData: {
			type: Object,
			default: function() {
				return null;
			}
		},
		marketList: {
			type: Array,
			default: function() {
				return [];
			}
		}
	},
	data: function() {
		return {
			formData: {
				vegetable_name: '',
				category: '其他',
				price: '',
				market_name: '',
				province: '',
				city: '',
				district: '',
				location_text: '',
				total_amount: '',
				remark: ''
			},
			regionValue: [],
			showMoreOptions: false,
			showVegetablePicker: false,
			showMarketPickerFlag: false,
			searchKeyword: '',
			selectedCategory: '全部',
			categories: ['全部', '叶菜类', '根茎类', '瓜果类', '豆类', '葱姜蒜', '菌菇类', '肉类', '海鲜类', '蛋类', '豆制品', '水果类'],
			itemCategories: ['叶菜类', '根茎类', '瓜果类', '豆类', '葱姜蒜', '菌菇类', '肉类', '海鲜类', '蛋类', '豆制品', '水果类', '其他'],
			presetVegetables: {
				'叶菜类': ['空心菜', '菠菜', '生菜', '油麦菜', '小白菜', '大白菜', '韭菜', '芹菜', '油菜', '香菜', '茼蒿', '芥蓝', '菜心', '空心菜梗'],
				'根茎类': ['土豆', '红薯', '萝卜', '白萝卜', '胡萝卜', '莲藕', '山药', '芋头', '洋葱', '竹笋', '莴笋', '芦笋'],
				'瓜果类': ['黄瓜', '西红柿', '茄子', '南瓜', '冬瓜', '丝瓜', '苦瓜', '西葫芦', '青椒', '红椒', '彩椒', '秋葵'],
				'豆类': ['豆角', '四季豆', '毛豆', '豌豆', '蚕豆', '荷兰豆', '扁豆', '刀豆'],
				'葱姜蒜': ['葱', '姜', '蒜', '辣椒', '小米辣', '干辣椒', '花椒'],
				'菌菇类': ['香菇', '平菇', '金针菇', '木耳', '杏鲍菇', '茶树菇', '口蘑', '鸡腿菇'],
				'肉类': ['猪肉', '五花肉', '里脊肉', '前腿肉', '后腿肉', '排骨', '猪蹄', '牛肉', '牛腩', '牛腱子', '羊肉', '羊腿', '羊排', '鸡翅', '鸡腿', '整鸡', '鸭肉'],
				'海鲜类': ['虾', '基围虾', '白虾', '河虾', '草虾', '虾仁', '螃蟹', '大闸蟹', '梭子蟹', '鱼类', '鲫鱼', '草鱼', '鲤鱼', '带鱼', '黄花鱼', '鲈鱼', '花蛤', '蛏子', '生蚝', '扇贝'],
				'蛋类': ['鸡蛋', '鸭蛋', '鹌鹑蛋', '皮蛋', '咸蛋'],
				'豆制品': ['豆腐', '嫩豆腐', '老豆腐', '豆干', '豆腐皮', '腐竹', '油豆腐', '千张'],
				'水果类': ['苹果', '香蕉', '橙子', '橘子', '梨', '西瓜', '葡萄', '草莓', '樱桃', '芒果', '菠萝', '猕猴桃', '火龙果', '蓝莓']
			},
			filteredList: []
		};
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
		show: function(newVal) {
			if (newVal) {
				this.initForm();
			}
		},
		searchKeyword: function() {
			this.updateFilteredList();
		},
		selectedCategory: function() {
			this.updateFilteredList();
		}
	},
	methods: {
		initForm: function() {
			var initialData = this.initialFormData || {};
			var province = initialData.province || '';
			var city = initialData.city || '';
			var district = initialData.district || '';
			this.formData = {
				vegetable_name: this.vegetableName || initialData.vegetable_name || '',
				category: initialData.category || '其他',
				price: this.formatInputNumber(initialData.price),
				market_name: initialData.market_name !== undefined ? initialData.market_name : (this.defaultMarketName || ''),
				province: province,
				city: city,
				district: district,
				location_text: initialData.location_text || '',
				total_amount: this.formatInputNumber(initialData.total_amount),
				remark: initialData.remark || ''
			};
			this.regionValue = province || city || district ? [province, city, district] : [];
			this.showMoreOptions = !!(
				this.formData.market_name ||
				this.formData.remark ||
				this.formData.total_amount ||
				province ||
				city ||
				district
			);
			this.searchKeyword = '';
			this.selectedCategory = '全部';
		},

		handleClose: function() {
			this.$emit('close');
		},

		handleSubmit: function() {
			if (!this.formData.vegetable_name.trim()) {
				uni.showToast({
					title: '请输入菜名',
					icon: 'none'
				});
				return;
			}

			if (!this.formData.price || this.formData.price <= 0) {
				uni.showToast({
					title: '请输入有效价格',
					icon: 'none'
				});
				return;
			}

			var marketName = this.formData.market_name.trim();
			var submitData = {
				vegetable_name: this.formData.vegetable_name.trim(),
				category: this.formData.category || '其他',
				price: this.formData.price,
				market_name: marketName,
				province: this.formData.province || '',
				city: this.formData.city || '',
				district: this.formData.district || '',
				location_text: this.locationText || '',
				total_amount: this.formData.total_amount || '',
				remark: this.formData.remark || ''
			};

			this.$emit('submit', submitData);
		},

		openVegetablePicker: function() {
			this.selectedCategory = '全部';
			this.searchKeyword = '';
			this.updateFilteredList();
			this.showVegetablePicker = true;
		},

		openMarketPicker: function() {
			this.showMarketPickerFlag = true;
		},

		selectCategory: function(cat) {
			this.selectedCategory = cat;
			this.updateFilteredList();
		},

		selectItemCategory: function(cat) {
			this.formData.category = cat;
		},

		getCategoryByVegetable: function(name) {
			var keys = Object.keys(this.presetVegetables);
			for (var i = 0; i < keys.length; i++) {
				var category = keys[i];
				var list = this.presetVegetables[category] || [];
				if (list.indexOf(name) > -1) {
					return category;
				}
			}
			return '其他';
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
			this.formData.category = this.selectedCategory === '全部' ? this.getCategoryByVegetable(name) : this.selectedCategory;
			this.showVegetablePicker = false;
		},

		selectMarket: function(name) {
			this.formData.market_name = name;
			this.showMarketPickerFlag = false;
		},

		formatInputNumber: function(value) {
			if (value === undefined || value === null || value === '') {
				return '';
			}
			var numberValue = Number(value);
			if (isNaN(numberValue)) {
				return '';
			}
			return numberValue.toFixed(2);
		},

		onPriceInput: function(e) {
			var value = e.detail.value;
			if (!value) return;
			var dotIndex = value.indexOf('.');
			if (dotIndex !== -1) {
				var decimalPart = value.substring(dotIndex + 1);
				if (decimalPart.length > 2) {
					var newValue = value.substring(0, dotIndex + 1) + decimalPart.substring(0, 2);
					this.$nextTick(function() {
						this.formData.price = newValue;
					});
					return;
				}
			}
		},

		onPriceBlur: function() {
			if (this.formData.price) {
				var value = String(this.formData.price).replace(/[^\d.]/g, '');
				var dotIndex = value.indexOf('.');
				if (dotIndex !== -1) {
					var beforeDot = value.substring(0, dotIndex + 1);
					var afterDot = value.substring(dotIndex + 1).replace(/\./g, '').substring(0, 2);
					value = beforeDot + afterDot;
				}
				if (value) {
					this.formData.price = parseFloat(value).toFixed(2);
				} else {
					this.formData.price = '';
				}
			}
		},

		onTotalAmountBlur: function() {
			if (this.formData.total_amount) {
				var value = String(this.formData.total_amount).replace(/[^\d.]/g, '');
				var dotIndex = value.indexOf('.');
				if (dotIndex !== -1) {
					var beforeDot = value.substring(0, dotIndex + 1);
					var afterDot = value.substring(dotIndex + 1).replace(/\./g, '').substring(0, 2);
					value = beforeDot + afterDot;
				}
				if (value) {
					this.formData.total_amount = parseFloat(value).toFixed(2);
				} else {
					this.formData.total_amount = '';
				}
			}
		}
	}
};
</script>

<style scoped>
.modal-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.6);
	backdrop-filter: blur(10rpx);
	z-index: 1000;
	display: flex;
	align-items: flex-end;
}

.modal-content {
	width: 100%;
	height: 85vh;
	background-color: #fff;
	border-radius: 40rpx 40rpx 0 0;
	display: flex;
	flex-direction: column;
	overflow: hidden;
}

.modal-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 36rpx 30rpx;
	border-bottom: 1rpx solid #F0F0F0;
	background: linear-gradient(180deg, #F0FDF4 0%, #fff 100%);
	flex-shrink: 0;
}

.modal-title {
	font-size: 36rpx;
	font-weight: bold;
	background: linear-gradient(135deg, #00C853 0%, #00E676 100%);
	-webkit-background-clip: text;
	-webkit-text-fill-color: transparent;
	background-clip: text;
}

.modal-close {
	font-size: 28rpx;
	color: #00C853;
	font-weight: bold;
}

.modal-form-scroll {
	flex: 1;
	overflow-y: scroll;
}

.form {
	padding: 30rpx;
	padding-bottom: 20rpx;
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
	font-weight: 500;
}

.input {
	width: 100%;
	height: 90rpx;
	background-color: #F8F8F8;
	border-radius: 16rpx;
	padding: 0 24rpx;
	font-size: 30rpx;
	color: #333;
	box-sizing: border-box;
	border: 2rpx solid transparent;
	transition: all 0.3s ease;
}

.input:focus {
	background-color: #fff;
	border-color: #00C853;
	box-shadow: 0 0 0 6rpx rgba(0, 200, 83, 0.1);
}

.input.disabled {
	background-color: #EEEEEE;
	color: #999;
}

.input-placeholder {
	color: #AAA;
}

.input-wrapper {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 90rpx;
	background-color: #F8F8F8;
	border-radius: 16rpx;
	padding: 0 24rpx;
	border: 2rpx solid transparent;
}

.input-wrapper .input {
	flex: 1;
	background-color: transparent;
	padding: 0;
}

.market-input {
	flex: 1;
	background-color: #F8F8F8;
}

.input-with-btn {
	display: flex;
	align-items: center;
	gap: 16rpx;
}

.input-with-btn .input {
	flex: 1;
	background-color: #F8F8F8;
}

.select-btn {
	padding: 14rpx 28rpx;
	background: linear-gradient(135deg, #00C853 0%, #00E676 100%);
	color: #fff;
	font-size: 26rpx;
	border: none;
	border-radius: 12rpx;
	white-space: nowrap;
	font-weight: bold;
	box-shadow: 0 4rpx 15rpx rgba(0, 200, 83, 0.3);
}

.arrow {
	font-size: 40rpx;
	color: #BBB;
	font-weight: 300;
	transform: rotate(90deg);
}

.more-section {
	margin-top: 10rpx;
	border-top: 1rpx solid #F0F0F0;
	padding-top: 20rpx;
}

.more-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 10rpx 0;
}

.more-title {
	font-size: 28rpx;
	color: #666;
	font-weight: 500;
}

.more-arrow {
	font-size: 24rpx;
	color: #999;
	transition: transform 0.3s ease;
}

.more-arrow.expanded {
	transform: rotate(180deg);
}

.more-content {
	max-height: 0;
	overflow: hidden;
	transition: max-height 0.3s ease;
}

.more-content.show {
	max-height: 800rpx;
}

.modal-footer {
	padding: 20rpx 30rpx;
	padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
	border-top: 1rpx solid #F0F0F0;
	background: #fff;
	flex-shrink: 0;
}

.submit-btn {
	width: 100%;
	height: 96rpx;
	background: linear-gradient(135deg, #00C853 0%, #00E676 100%);
	color: #fff;
	font-size: 34rpx;
	border-radius: 48rpx;
	border: none;
	font-weight: bold;
	box-shadow: 0 8rpx 25rpx rgba(0, 200, 83, 0.4);
}

.picker-overlay-fixed {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.6);
	backdrop-filter: blur(10rpx);
	z-index: 3000;
	display: flex;
	align-items: flex-end;
}

.picker-content {
	width: 100%;
	height: 75vh;
	max-height: 80vh;
	background-color: #fff;
	border-radius: 40rpx 40rpx 0 0;
	display: flex;
	flex-direction: column;
	overflow: visible;
}

.picker-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 36rpx 30rpx;
	border-bottom: 1rpx solid #F0F0F0;
	background: linear-gradient(180deg, #F0FDF4 0%, #fff 100%);
}

.picker-title {
	font-size: 36rpx;
	font-weight: bold;
	background: linear-gradient(135deg, #00C853 0%, #00E676 100%);
	-webkit-background-clip: text;
	-webkit-text-fill-color: transparent;
	background-clip: text;
}

.picker-close {
	font-size: 28rpx;
	color: #00C853;
	font-weight: bold;
}

.search-input-wrapper {
	padding: 20rpx 30rpx 10rpx;
}

.search-placeholder {
	color: #AAA;
}

.category-tabs {
	padding: 20rpx 30rpx;
	border-bottom: 1rpx solid #F0F0F0;
	box-sizing: border-box;
}

.category-tabs-inline {
	padding: 0;
	border-bottom: none;
}

.category-tabs-content {
	white-space: nowrap;
}

.category-tab {
	display: inline-block;
	padding: 12rpx 28rpx;
	margin-right: 16rpx;
	font-size: 28rpx;
	line-height: 48rpx;
	color: #666;
	background-color: #F5F5F5;
	border-radius: 30rpx;
	font-weight: 500;
	transition: all 0.3s ease;
	vertical-align: middle;
}

.category-tab.active {
	background: linear-gradient(135deg, #00C853 0%, #00E676 100%);
	color: #fff;
	box-shadow: 0 4rpx 15rpx rgba(0, 200, 83, 0.3);
}

.vegetable-list {
	flex: 1;
	padding: 20rpx 30rpx;
}

.vegetable-item {
	padding: 28rpx 0;
	border-bottom: 1rpx solid #F5F5F5;
	font-size: 32rpx;
	color: #333;
	font-weight: 500;
}

.vegetable-item:last-child {
	border-bottom: none;
}

.empty-market {
	padding: 80rpx 0;
	text-align: center;
	font-size: 28rpx;
	color: #999;
}
</style>
