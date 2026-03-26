<template>
	<view class="container">
		<!-- 加载状态 -->
		<view v-if="loading" class="loading">
			<text>加载中...</text>
		</view>

		<!-- 分享内容 -->
		<view v-else-if="shareData" class="share-content">
			<view class="share-card">
				<view class="card-header">
					<text class="icon">🥬</text>
					<text class="vegetable-name">{{ shareData.vegetable_name }}</text>
				</view>

				<view class="price-section">
					<text class="price-label">好价</text>
					<text class="price">¥{{ formatPrice(shareData.price) }}</text>
				</view>

				<view class="info-section">
					<view class="info-row">
						<text class="label">市场</text>
						<text class="value">{{ shareData.market_name }}</text>
					</view>
					<view v-if="shareData.location_text" class="info-row">
						<text class="label">位置</text>
						<text class="value">{{ shareData.location_text }}</text>
					</view>
					<view class="info-row">
						<text class="label">时间</text>
						<text class="value">{{ formatDate(shareData.create_time) }}</text>
					</view>
				</view>

				<view class="sharer">
					<text>好友分享的菜价信息</text>
				</view>
			</view>

			<!-- 操作按钮 -->
			<view class="actions">
				<button class="action-btn copy-btn" @click="copyToMyRecords">
					<text>复制到我的记录</text>
				</button>
			</view>

			<!-- 覆盖确认弹窗 -->
			<view v-if="showConfirm" class="confirm-mask" @click="showConfirm = false">
				<view class="confirm-content" @click.stop>
					<text class="confirm-title">确认覆盖？</text>
					<text class="confirm-message">
						您已有"{{ shareData.vegetable_name }}"在"{{ existingMarket }}"的记录，是否覆盖？
					</text>
					<view class="confirm-buttons">
						<button class="confirm-btn cancel" @click="cancelCopy">取消</button>
						<button class="confirm-btn confirm" @click="doCopy">覆盖</button>
					</view>
				</view>
			</view>
		</view>

		<!-- 空状态 -->
		<view v-else class="empty">
			<text>分享信息不存在</text>
		</view>
	</view>
</template>

<script>
export default {
	data: function() {
		return {
			shareData: null,
			existingMarket: '',
			showConfirm: false,
			pendingData: null,
			loading: false
		}
	},
	onLoad: function(options) {
		// 从分享参数中获取 share_id
		if (options.share_id) {
			this.loadShareData(options.share_id);
		}
		// 兼容旧格式
		if (options.data) {
			try {
				this.shareData = JSON.parse(decodeURIComponent(options.data));
			} catch (e) {
				console.log('解析分享数据失败', e);
			}
		}
	},
	methods: {
		loadShareData: function(shareId) {
			var self = this;
			var priceRecordObj = uniCloud.importObject('price-record');

			priceRecordObj.copy(shareId).then(function(res) {
				// 这里只是获取分享信息，不是复制
				// 实际复制逻辑在 copyToMyRecords 中
			}).catch(function(e) {
				console.log('Error:', e);
			});
		},
		formatPrice: function(price) {
			return price.toFixed(2);
		},

		formatDate: function(dateStr) {
			if (!dateStr) return '';
			var date = new Date(dateStr);
			var month = (date.getMonth() + 1).toString();
			var day = date.getDate().toString();
			return month + '月' + day + '日';
		},

		copyToMyRecords: function() {
			var self = this;

			uni.showLoading({
				title: '处理中...'
			});

			var priceRecordObj = uniCloud.importObject('price-record');
			var data = {
				vegetable_id: self.shareData.vegetable_id || '',
				vegetable_name: self.shareData.vegetable_name,
				price: self.shareData.price,
				market_name: self.shareData.market_name,
				province: self.shareData.province || '',
				city: self.shareData.city || '',
				district: self.shareData.district || '',
				location_text: self.shareData.location_text || ''
			};

			priceRecordObj.add(data).then(function(res) {
				if (res.errCode === 0) {
					uni.showToast({
						title: '复制成功',
						icon: 'success'
					});

					setTimeout(function() {
						uni.switchTab({
							url: '/pages/index/index'
						});
					}, 1500);
				} else if (res.errCode === 'ALREADY_EXISTS') {
					// 需要确认覆盖
					self.existingMarket = res.data.existing.market_name;
					self.pendingData = data;
					self.showConfirm = true;
				} else {
					uni.showToast({
						title: res.errMsg || '复制失败',
						icon: 'none'
					});
				}
			}).catch(function(e) {
				console.log('Error:', e);
				uni.showToast({
					title: e.errMsg || '复制失败',
					icon: 'none'
				});
			}).finally(function() {
				uni.hideLoading();
			});
		},

		cancelCopy: function() {
			this.showConfirm = false;
			this.pendingData = null;
		},

		doCopy: function() {
			var self = this;
			self.showConfirm = false;

			uni.showLoading({
				title: '处理中...'
			});

			var priceRecordObj = uniCloud.importObject('price-record');
			priceRecordObj.add(self.pendingData).then(function(res) {
				if (res.errCode === 0) {
					uni.showToast({
						title: '复制成功',
						icon: 'success'
					});

					setTimeout(function() {
						uni.switchTab({
							url: '/pages/index/index'
						});
					}, 1500);
				}
			}).catch(function(e) {
				console.log('Error:', e);
				uni.showToast({
					title: e.errMsg || '复制失败',
					icon: 'none'
				});
			}).finally(function() {
				uni.hideLoading();
				self.pendingData = null;
			});
		}
	}
}
</script>

<style scoped>
.container {
	min-height: 100vh;
	background-color: #F5F5F5;
	padding: 30rpx;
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

.share-content {
	padding-bottom: 120rpx;
}

.share-card {
	background-color: #fff;
	border-radius: 24rpx;
	overflow: hidden;
}

.card-header {
	background-color: #4CAF50;
	padding: 40rpx 30rpx;
	display: flex;
	align-items: center;
	gap: 20rpx;
}

.icon {
	font-size: 60rpx;
}

.vegetable-name {
	font-size: 40rpx;
	font-weight: bold;
	color: #fff;
}

.price-section {
	background-color: #FFF3E0;
	padding: 30rpx;
	display: flex;
	align-items: baseline;
	gap: 20rpx;
}

.price-label {
	font-size: 28rpx;
	color: #F57C00;
}

.price {
	font-size: 64rpx;
	font-weight: bold;
	color: #FF5722;
}

.info-section {
	padding: 30rpx;
}

.info-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 0;
	border-bottom: 1rpx solid #F5F5F5;
}

.info-row:last-child {
	border-bottom: none;
}

.info-row .label {
	font-size: 28rpx;
	color: #999;
}

.info-row .value {
	font-size: 28rpx;
	color: #333;
}

.sharer {
	padding: 20rpx 30rpx;
	background-color: #F5F5F5;
	text-align: center;
	font-size: 24rpx;
	color: #999;
}

.actions {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	padding: 20rpx 30rpx;
	background-color: #fff;
	border-top: 1rpx solid #EEE;
}

.action-btn {
	height: 88rpx;
	border-radius: 44rpx;
	font-size: 32rpx;
	border: none;
}

.copy-btn {
	background-color: #4CAF50;
	color: #fff;
}

/* 确认弹窗 */
.confirm-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 1000;
	display: flex;
	align-items: center;
	justify-content: center;
}

.confirm-content {
	width: 560rpx;
	background-color: #fff;
	border-radius: 24rpx;
	padding: 40rpx;
}

.confirm-title {
	font-size: 32rpx;
	font-weight: bold;
	color: #333;
	display: block;
	margin-bottom: 20rpx;
}

.confirm-message {
	font-size: 28rpx;
	color: #666;
	display: block;
	margin-bottom: 40rpx;
	line-height: 1.6;
}

.confirm-buttons {
	display: flex;
	gap: 20rpx;
}

.confirm-btn {
	flex: 1;
	height: 80rpx;
	border-radius: 40rpx;
	font-size: 28rpx;
	border: none;
}

.confirm-btn.cancel {
	background-color: #F5F5F5;
	color: #666;
}

.confirm-btn.confirm {
	background-color: #4CAF50;
	color: #fff;
}
</style>
