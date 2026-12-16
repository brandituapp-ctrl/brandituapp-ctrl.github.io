(() => {
  const inquiry = document.querySelector('#inquiry');
  const selection = document.querySelector('#lot-selection');
  const mount = document.querySelector('#inquiry-mount');
  const status = document.querySelector('#form-status');
  const openButton = document.querySelector('#load-inquiry');
  const widgetId = '6a9b54f998f3179f2e5e6679';
  openButton.hidden = false;

  function openInquiry() {
    if (!openButton.hidden) {
      openButton.hidden = true;
      mount.hidden = false;
      status.hidden = false;
      status.textContent = 'Loading the Union Warehouses inquiry form…';

      const loader = document.createElement('script');
      loader.src = 'https://widgets.leadconnectorhq.com/loader.js';
      loader.dataset.resourcesUrl = 'https://widgets.leadconnectorhq.com/chat-widget/loader.js';
      loader.dataset.widgetId = widgetId;

      const waiting = setInterval(() => {
        const widget = mount.querySelector('chat-widget');
        if (widget && widget.getBoundingClientRect().height > 40) {
          status.hidden = true;
          clearInterval(waiting);
          clearTimeout(timeout);
        }
      }, 250);
      const timeout = setTimeout(showFallback, 12000);
      loader.addEventListener('error', showFallback, { once: true });
      mount.append(loader);

      function showFallback() {
        status.hidden = false;
        status.textContent = 'The form is taking longer to load. You can use the inquiry page below.';
        clearTimeout(timeout);
        // The same widget may still arrive after the message appears. Stop checking after 30 seconds.
        setTimeout(() => clearInterval(waiting), 18000);
      }
    }
    inquiry.focus({ preventScroll: true });
  }

  openButton.addEventListener('click', openInquiry);
  document.querySelectorAll('a[data-lot]').forEach((control) => {
    control.addEventListener('click', () => {
      selection.hidden = false;
      selection.textContent = control.dataset.lot;
      openInquiry();
    });
  });
})();
