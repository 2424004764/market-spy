function getStatusBarHeight() {
	try {
		var systemInfo = uni.getSystemInfoSync();
		return systemInfo.statusBarHeight || 0;
	} catch (e) {
		return 0;
	}
}

function getPageTopPaddingStyle(statusBarHeight) {
	return {
		paddingTop: (Number(statusBarHeight || 0) + 44) + 'px'
	};
}

function navigateBackOrHome() {
	var pages = getCurrentPages();
	if (pages.length > 1) {
		uni.navigateBack();
		return;
	}
	uni.reLaunch({
		url: '/pages/index/index'
	});
}

function formatPrice(price) {
	return Number(price || 0).toFixed(2);
}

function getPriceParts(price) {
	var formatted = formatPrice(price).split('.');
	return {
		integer: formatted[0],
		decimal: formatted[1]
	};
}

function formatMonthDay(dateValue) {
	if (!dateValue) return '';
	var date = new Date(dateValue);
	var month = (date.getMonth() + 1).toString();
	if (month.length < 2) month = '0' + month;
	var day = date.getDate().toString();
	if (day.length < 2) day = '0' + day;
	return month + '-' + day;
}

function formatMonthDayTime(dateValue) {
	if (!dateValue) return '';
	var date = new Date(dateValue);
	var base = formatMonthDay(date);
	var hour = date.getHours().toString();
	if (hour.length < 2) hour = '0' + hour;
	var minute = date.getMinutes().toString();
	if (minute.length < 2) minute = '0' + minute;
	return base + ' ' + hour + ':' + minute;
}

var uiHelper = {
	getStatusBarHeight: getStatusBarHeight,
	getPageTopPaddingStyle: getPageTopPaddingStyle,
	navigateBackOrHome: navigateBackOrHome,
	formatPrice: formatPrice,
	getPriceParts: getPriceParts,
	formatMonthDay: formatMonthDay,
	formatMonthDayTime: formatMonthDayTime
};

export {
	getStatusBarHeight,
	getPageTopPaddingStyle,
	navigateBackOrHome,
	formatPrice,
	getPriceParts,
	formatMonthDay,
	formatMonthDayTime
};

export default uiHelper;
