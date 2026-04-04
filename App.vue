<script>
	export default {
		onLaunch: function() {
			console.log('App Launch')
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style>
	/* 每个页面公共 css */
	button,
	.action-btn,
	.select-btn,
	.submit-btn,
	.confirm-btn,
	.filter-tab,
	.category-tab,
	.vegetable-item,
	.nav-back,
	.modal-close,
	.picker-close,
	.more-header,
	.record-badge {
		transition: transform 0.14s ease, opacity 0.14s ease, filter 0.14s ease, box-shadow 0.14s ease, background-color 0.14s ease;
		-webkit-tap-highlight-color: transparent;
	}

	button:active,
	.action-btn:active,
	.select-btn:active,
	.submit-btn:active,
	.confirm-btn:active,
	.filter-tab:active,
	.category-tab:active,
	.vegetable-item:active,
	.nav-back:active,
	.modal-close:active,
	.picker-close:active,
	.more-header:active,
	.record-badge:active {
		transform: scale(0.97);
		opacity: 0.92;
		filter: brightness(0.98);
	}

	.price-card {
		transition: transform 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease, filter 0.16s ease;
		-webkit-tap-highlight-color: transparent;
	}

	.price-card:active {
		transform: scale(0.985);
		opacity: 0.96;
		filter: brightness(0.99);
	}

	.add-button {
		transition: transform 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease, filter 0.16s ease;
		-webkit-tap-highlight-color: transparent;
	}

	.add-button:active {
		transform: translateX(-50%) scale(0.94);
		opacity: 0.96;
		filter: brightness(0.98);
	}
</style>
