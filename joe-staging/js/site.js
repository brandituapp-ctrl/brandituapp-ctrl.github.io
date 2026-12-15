/* Joe And The Lock: mobile menu toggle; forms stay inert on this build. */
(function(){
 var m=document.querySelector('.mobile-nav');
 function build(){
  if(!m||m.querySelector('.mobile-list'))return;
  var src=document.querySelector('#nav-list');if(!src)return;
  var ul=document.createElement('ul');ul.className='mobile-list';
  src.querySelectorAll('a').forEach(function(a){
   var li=document.createElement('li');var c=document.createElement('a');
   c.href=a.getAttribute('href');c.textContent=a.textContent.trim();
   if(a.closest('.sub'))li.className='mobile-sub';
   li.appendChild(c);ul.appendChild(li);});
  m.appendChild(ul);}
 if(m){var bar=m.querySelector('.mobile-bar')||m;
  bar.addEventListener('click',function(e){
   if(e.target.closest('.mobile-menu')||e.target.closest('.mobile-list'))return;
   build();m.classList.toggle('opened');m.classList.toggle('closed');});}
 document.querySelectorAll('form').forEach(function(f){f.addEventListener('submit',function(e){e.preventDefault();});});
})();
