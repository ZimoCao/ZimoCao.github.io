import './sidebar.css';
const sidebar=document.querySelector('.sidebar');
if(sidebar&&!sidebar.querySelector('.sidebar-profile-card')){
 const identity=sidebar.querySelector('.identity'),info=sidebar.querySelector('.personal-info');
 const profile=document.createElement('div');profile.className='sidebar-profile-card';identity.before(profile);profile.append(identity,info);
 sidebar.querySelector('nav')?.classList.add('sidebar-nav-card');
 const gallery=sidebar.querySelector('.mini-gallery'),tools=sidebar.querySelector('.sidebar-tools');
 const galleryCard=document.createElement('div');galleryCard.className='sidebar-gallery-card';gallery.before(galleryCard);galleryCard.append(gallery,tools);
}
