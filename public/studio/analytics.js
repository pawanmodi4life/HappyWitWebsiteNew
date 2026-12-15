// Only count traffic on the official HappyWit domain.
if (['www.happywitevents.com','happywitevents.com'].includes(location.hostname)) {
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=G-GSV5HKZPM2';
  window.dataLayer = window.dataLayer || [];
  const gtag = window.gtag = function(){window.dataLayer.push(arguments)};
  gtag('js', new Date());
  gtag('config', 'G-GSV5HKZPM2');
  document.head.appendChild(tag);

  const trackContactClick = (event) => {
    // Include primary, keyboard and middle-click activation, excluding right-clicks.
    if (event.button > 1 || !(event.target instanceof Element)) return;

    const link = event.target.closest('a[href]');
    if (!link) return;

    let destination;
    try {
      destination = new URL(link.href, window.location.href);
    } catch {
      return;
    }

    let method;
    if (destination.protocol === 'tel:') {
      method = 'phone';
    } else if (destination.protocol === 'mailto:') {
      method = 'email';
    } else if (
      destination.protocol === 'whatsapp:' ||
      (['https:', 'http:'].includes(destination.protocol) &&
        ['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(destination.hostname))
    ) {
      method = 'whatsapp';
    } else {
      return;
    }

    const section = link.closest('section[id], header');
    try {
      // Send only the method and page section. Never include enquiry text.
      gtag('event', `contact_${method}_click`, {
        contact_method: method,
        contact_location: section?.id || section?.tagName.toLowerCase() || 'other',
      });
    } catch {
      // Contact links still work if analytics is unavailable.
    }
  };

  // Delegation also covers links mounted later in profile panels.
  document.addEventListener('click', trackContactClick, true);
  document.addEventListener('auxclick', trackContactClick, true);


}
