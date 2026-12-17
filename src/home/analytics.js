// Only the published homepage sends page views. Never import this in the guestbook.
const id=import.meta.env.VITE_GA4_ID;
if(import.meta.env.PROD && /^G-[A-Z0-9]+$/.test(id) &&
   location.hostname==='zimocao.github.io' && navigator.globalPrivacyControl!==true &&
   navigator.doNotTrack!=='1'){
  const script=document.createElement('script');
  script.async=true;
  script.src='https://www.googletagmanager.com/gtag/js?id='+id;
  window.dataLayer=window.dataLayer||[];
  function gtag(){window.dataLayer.push(arguments);}
  gtag('js',new Date());
  gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,
    page_location:location.origin+location.pathname});
  document.head.append(script);
}
