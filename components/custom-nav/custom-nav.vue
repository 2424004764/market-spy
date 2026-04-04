<template>
	<view class="custom-nav" :style="{ paddingTop: statusBarHeight + 'px' }">
		<view class="nav-bubbles">
			<view class="nav-bubble nav-bubble-1"></view>
			<view class="nav-bubble nav-bubble-2"></view>
			<view class="nav-bubble nav-bubble-3"></view>
			<view class="nav-bubble nav-bubble-4"></view>
			<view class="nav-bubble nav-bubble-5"></view>
		</view>
		<view class="nav-header">
			<view
				v-if="showBack"
				class="nav-back"
				@click="$emit('back')"
			>
				<image
					v-if="backIcon"
					class="nav-back-icon"
					:src="backIcon"
					mode="aspectFit"
					:style="{ width: backIconWidth + 'rpx', height: backIconHeight + 'rpx' }"
				/>
				<text
					v-else
					class="nav-back-text"
					:style="{ fontSize: backSize + 'rpx' }"
				>{{ backText }}</text>
			</view>
			<view v-if="titleDecor" class="nav-title-wrap" :style="{ maxWidth: titleMaxWidth + 'rpx' }">
				<text class="nav-title" :style="titleStyle">{{ title }}</text>
				<view class="title-bubble title-bubble-lg"></view>
				<view class="title-bubble title-bubble-md"></view>
				<view class="title-bubble title-bubble-sm"></view>
			</view>
			<text
				v-else
				class="nav-title nav-title-plain"
				:style="[titleStyle, { maxWidth: titleMaxWidth + 'rpx' }]"
			>{{ title }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'CustomNav',
	emits: ['back'],
	props: {
		statusBarHeight: {
			type: Number,
			default: 0
		},
		title: {
			type: String,
			default: ''
		},
		showBack: {
			type: Boolean,
			default: false
		},
		backText: {
			type: String,
			default: '<'
		},
		backIcon: {
			type: String,
			default: ''
		},
		backIconWidth: {
			type: Number,
			default: 42
		},
		backIconHeight: {
			type: Number,
			default: 42
		},
		backSize: {
			type: Number,
			default: 48
		},
		titleSize: {
			type: Number,
			default: 32
		},
		titleMaxWidth: {
			type: Number,
			default: 500
		},
		letterSpacing: {
			type: Number,
			default: 0
		},
		titleDecor: {
			type: Boolean,
			default: false
		}
	},
	computed: {
		titleStyle: function() {
			return {
				fontSize: this.titleSize + 'rpx',
				letterSpacing: this.letterSpacing ? this.letterSpacing + 'rpx' : '0'
			};
		}
	}
}
</script>

<style scoped>
.custom-nav {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	z-index: 999;
	background: linear-gradient(135deg, #00C853 0%, #00E676 100%);
	overflow: hidden;
}

.nav-bubbles {
	position: absolute;
	inset: 0;
	pointer-events: none;
}

.nav-bubble {
	position: absolute;
	border-radius: 50%;
	background: rgba(255, 255, 255, 0.16);
	box-shadow: inset 0 0 0 1rpx rgba(255, 255, 255, 0.08);
	opacity: 0.9;
	will-change: transform;
}

.nav-bubble-1 {
	width: 64rpx;
	height: 64rpx;
	top: 8rpx;
	left: 16%;
	animation: navBubbleFloatA 8.8s ease-in-out infinite alternate;
}

.nav-bubble-2 {
	width: 34rpx;
	height: 34rpx;
	top: 24rpx;
	left: 42%;
	background: rgba(255, 255, 255, 0.12);
	animation: navBubbleFloatB 6.7s ease-in-out infinite alternate;
}

.nav-bubble-3 {
	width: 48rpx;
	height: 48rpx;
	top: 2rpx;
	right: 18%;
	background: rgba(255, 255, 255, 0.18);
	animation: navBubbleFloatC 9.6s ease-in-out infinite alternate;
}

.nav-bubble-4 {
	width: 24rpx;
	height: 24rpx;
	top: 42rpx;
	right: 32%;
	background: rgba(255, 255, 255, 0.14);
	animation: navBubbleFloatB 7.4s ease-in-out infinite alternate-reverse;
}

.nav-bubble-5 {
	width: 18rpx;
	height: 18rpx;
	top: 14rpx;
	right: 10%;
	background: rgba(255, 255, 255, 0.22);
	animation: navBubbleFloatA 5.9s ease-in-out infinite alternate-reverse;
}

.nav-header {
	height: 88rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	position: relative;
	z-index: 2;
}

.nav-back {
	position: absolute;
	left: 30rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 72rpx;
	min-height: 72rpx;
}

.nav-back-text {
	color: #fff;
	font-weight: 300;
	line-height: 1;
}

.nav-back-icon {
	display: block;
}

.nav-title {
	font-weight: bold;
	color: #fff;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	position: relative;
	z-index: 1;
}

.nav-title-plain {
	display: block;
}

.nav-title-wrap {
	position: relative;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 0 24rpx;
	isolation: isolate;
}

.title-bubble {
	position: absolute;
	border-radius: 50%;
	background: rgba(255, 255, 255, 0.22);
	backdrop-filter: blur(4rpx);
	z-index: -1;
	pointer-events: none;
}

.title-bubble-lg {
	width: 48rpx;
	height: 48rpx;
	left: 50%;
	top: -6rpx;
	transform: translateX(-50%);
}

.title-bubble-md {
	width: 30rpx;
	height: 30rpx;
	left: 50%;
	top: 20rpx;
	transform: translateX(-42rpx);
	background: rgba(255, 255, 255, 0.16);
}

.title-bubble-sm {
	width: 20rpx;
	height: 20rpx;
	left: 50%;
	top: -12rpx;
	transform: translateX(26rpx);
	background: rgba(255, 255, 255, 0.3);
}

@keyframes navBubbleFloatA {
	0% {
		transform: translate3d(0, 0, 0) scale(1);
	}
	23% {
		transform: translate3d(10rpx, 8rpx, 0) scale(1.06);
	}
	57% {
		transform: translate3d(-8rpx, 18rpx, 0) scale(0.96);
	}
	100% {
		transform: translate3d(16rpx, 6rpx, 0) scale(1.08);
	}
}

@keyframes navBubbleFloatB {
	0% {
		transform: translate3d(0, 0, 0) scale(1);
	}
	31% {
		transform: translate3d(-12rpx, 10rpx, 0) scale(0.92);
	}
	68% {
		transform: translate3d(8rpx, -2rpx, 0) scale(1.04);
	}
	100% {
		transform: translate3d(-16rpx, 14rpx, 0) scale(0.98);
	}
}

@keyframes navBubbleFloatC {
	0% {
		transform: translate3d(0, 0, 0) scale(1);
	}
	19% {
		transform: translate3d(-6rpx, 12rpx, 0) scale(1.04);
	}
	52% {
		transform: translate3d(14rpx, 20rpx, 0) scale(0.94);
	}
	100% {
		transform: translate3d(-10rpx, 4rpx, 0) scale(1.1);
	}
}
</style>
