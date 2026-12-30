const SUPABASE_URL = 'https://qfamrxtzhkwlzbhrwnnd.supabase.co';
const SUPABASE_KEY = 'sb_publishable_r_O1jVM8FY454lTFwkfH-A_4zdw1YWY';

export function trackClick(button, product, size) {
  try {
    let visitorId = localStorage.getItem('visitor_id');
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem('visitor_id', visitorId);
    }

    fetch(`${SUPABASE_URL}/rest/v1/click_events`, {
      method: 'POST',
      keepalive: true, // finishes even if the page changes
      headers: {
        apikey: SUPABASE_KEY,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        button,
        product_id: product.id,
        product_name: product.name,
        size: String(size),
        price: Number(product.price),
        visitor_id: visitorId,
        device: navigator.userAgent,
        screen: `${window.screen.width}x${window.screen.height}`,
        language: navigator.language,
        referrer: document.referrer,
        page_url: window.location.href,
      }),
    })
      .then((res) => !res.ok && console.error('Tracking failed:', res.status))
      .catch(console.error);
  } catch (err) {
    console.error(err); // tracking must never break the buttons
  }
}