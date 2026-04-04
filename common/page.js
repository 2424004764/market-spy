import uiHelper from '@/common/ui.js';

export default {
	data: function() {
		return {
			statusBarHeight: uiHelper.getStatusBarHeight()
		};
	},
	computed: {
		pageTopPaddingStyle: function() {
			return uiHelper.getPageTopPaddingStyle(this.statusBarHeight);
		}
	},
	methods: {
		goBackOrHome: function() {
			uiHelper.navigateBackOrHome();
		}
	}
};
