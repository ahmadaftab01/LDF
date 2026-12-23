const api=async(url,method='GET',body)=>{const r=await fetch('/api/'+url,{method,headers:{'Content-Type':'application/json'},body:body&&JSON.stringify(body)}),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Request failed.');return d};
const blank=()=>({name:'',username:'',email:'',password:'',dept:'',reason:'',avatar:''});
Vue.createApp({
data:()=>({c:null,me:null,page:'home',open:false,msg:'',form:blank(),members:[],users:[],edit:null,section:'announcements',draft:null,
  links:['home','leadership','departments','mission','constitution','ranks','fame','notices','faq','contact']}),
computed:{share(){return 'https://wa.me/?text='+encodeURIComponent('Lesbian Defense Force (fictional, for fun) '+location.origin)}},
async mounted(){addEventListener('hashchange',this.route);try{this.c=await api('content')}catch(e){this.msg=e.message;return}this.me=await api('me').catch(()=>null);this.route()},
methods:{
 say(m){this.msg=m;setTimeout(()=>this.msg='',4000)},
 async run(f,ok){try{await f();if(ok)this.say(ok)}catch(e){this.say(e.message)}},
 route(){this.page=location.hash.slice(1)||'home';this.open=false;this.edit=null;scrollTo(0,0);
  if(['dashboard','admin'].includes(this.page)&&!this.me)return location.hash='login';
  if(this.page==='admin'&&this.me.role!=='admin')return location.hash='dashboard';
  if(this.page==='join')this.form=blank();if(this.page==='dashboard')this.load();if(this.page==='admin'){this.loadUsers();this.pick()}},
 async load(){this.form={...this.me};if(this.me.status==='approved')this.run(async()=>this.members=await api('members'))},
 async enter(path){await this.run(async()=>{await api(path,'POST',this.form);this.me=await api('me');this.form=blank();location.hash='dashboard'})},
 logout(){this.run(async()=>{await api('logout','POST');this.me=null;this.members=[];this.users=[];location.hash='home'})},
 saveMe(){this.run(async()=>{await api('me','PUT',this.form);this.me=await api('me')},'Profile updated.')},
 loadUsers(){this.run(async()=>this.users=await api('admin/users'))},
 saveUser(u){this.run(async()=>{await api('admin/users'+(u.id?'/'+u.id:''),u.id?'PUT':'POST',u);this.edit=null;this.loadUsers();this.me=await api('me')},'Member saved.')},
 status(u,s){this.saveUser({...u,status:s})},
 remove(u){if(confirm('Remove '+u.name+'?'))this.run(async()=>{await api('admin/users/'+u.id,'DELETE');this.loadUsers()},'Member removed.')},
 pick(){this.draft=JSON.parse(JSON.stringify(this.c[this.section]))},
 add(){const keys={announcements:['title','date','body'],leaders:['name','title','bio','photo'],departments:['name','head','description'],ranks:['name','duty'],fame:['name','honor'],faq:['question','answer']}[this.section];this.draft.unshift(Object.fromEntries(keys.map(k=>[k,''])))},
 publish(){this.run(async()=>{await api('admin/content/'+this.section,'PUT',{value:this.draft});this.c=await api('content')},'Published.')},
 upload(e,obj,key){const file=e.target.files[0];if(!file)return;const img=new Image();img.onload=()=>{const k=document.createElement('canvas'),s=Math.min(img.width,img.height);k.width=k.height=320;k.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,320,320);obj[key]=k.toDataURL('image/jpeg',.8);URL.revokeObjectURL(img.src)};img.onerror=()=>this.say('Choose an image file.');img.src=URL.createObjectURL(file)}
},
template:`
<header><a href="#home"><img src="/logo.svg" alt="LDF logo"></a><b>LDF</b><button class="menu alt" @click="open=!open" :aria-expanded="open">Menu</button>
<nav :class="{open}"><a v-for="l in links" :href="'#'+l" :class="{on:page===l}">{{l[0].toUpperCase()+l.slice(1)}}</a><a v-if="me" href="#dashboard">Dashboard</a><a v-if="me&&me.role==='admin'" href="#admin">Admin</a><a v-if="!me" href="#login">Log in</a><a v-else href="#" @click.prevent="logout">Log out</a></nav></header>
<div v-if="msg" class="msg" role="status">{{msg}}</div>
<template v-if="c">
<section v-if="page==='home'" class="hero"><div class="radar"></div><div><img src="/logo.svg" width="110" alt=""><h1>LESBIAN<br>DEFENSE FORCE</h1><h3>Strength, Unity, Loyalty & Defense.</h3>
<a class="btn" href="#departments">Explore Organization</a><a class="btn alt" href="#leadership">Meet Leadership</a><a class="btn alt" href="#join">Join LDF</a></div></section>
<main>
<template v-if="page==='home'"><h2>Who we are</h2><p>{{c.pages.introduction}}</p><h2>Our mission</h2><p>{{c.pages.mission}}</p></template>
<template v-if="page==='home'||page==='notices'"><h2>Official announcements</h2><div class="grid"><article class="card" v-for="a in c.announcements"><h3>{{a.title}}</h3><small>{{a.date}}</small><p class="pre">{{a.body}}</p></article></div></template>
<template v-if="page==='leadership'"><h2>Leadership and founders</h2><div class="grid"><article class="card" v-for="p in c.leaders"><img class="avatar" :src="p.photo||'/logo.svg'" :alt="p.name"><h3>{{p.name}}</h3><b>{{p.title}}</b><p>{{p.bio}}</p></article></div></template>
<template v-if="page==='departments'"><h2>Departments</h2><div class="grid"><article class="card" v-for="d in c.departments"><h3>{{d.name}}</h3><p>{{d.description}}</p><b>Head: {{d.head}}</b></article></div></template>
<template v-if="page==='mission'"><h2>Mission</h2><p>{{c.pages.mission}}</p><h2>Vision</h2><p>{{c.pages.vision}}</p></template>
<template v-if="page==='constitution'"><h2>Official LDF Constitution</h2><p class="pre">{{c.pages.constitution}}</p></template>
<template v-if="page==='ranks'"><h2>Ranks and hierarchy</h2><ol><li v-for="r in c.ranks"><h3>{{r.name}}</h3>{{r.duty}}</li></ol></template>
<template v-if="page==='fame'"><h2>Hall of Fame</h2><div class="grid"><article class="card" v-for="f in c.fame"><h3>{{f.name}}</h3>{{f.honor}}</article></div></template>
<template v-if="page==='faq'"><h2>Frequently asked questions</h2><details class="card" v-for="f in c.faq"><summary>{{f.question}}</summary><p>{{f.answer}}</p></details></template>
<template v-if="page==='contact'"><h2>Contact</h2><p class="pre">{{c.pages.contact}}</p></template>

<form class="form" v-if="page==='login'" @submit.prevent="enter('login')"><h2>Member log in</h2><label>Email<input type="email" v-model="form.email" required></label><label>Password<input type="password" v-model="form.password" required></label><button>Log in</button><a href="#join">Apply for membership</a></form>

<template v-if="page==='dashboard'&&me"><h2>Welcome, {{me.name}}</h2><div class="grid"><div class="card"><img class="avatar" :src="me.avatar||'/logo.svg'" alt="Your photo"><h3>@{{me.username}}</h3>Status: <b>{{me.status}}</b><br>Rank: {{me.rank}}<br>{{me.designation}}<br>{{me.dept}}</div>
<div class="card"><h3>Latest announcements</h3><p v-for="a in c.announcements.slice(0,3)"><b>{{a.title}}</b><br>{{a.body}}</p></div>
<div class="card"><h3>Your department</h3><p v-for="d in c.departments.filter(d=>d.name===me.dept)">{{d.description}}<br>Head: {{d.head}}</p></div></div></template>

<form class="form" v-if="page==='join'||(page==='dashboard'&&me)" @submit.prevent="page==='join'?enter('register'):saveMe()"><h2>{{page==='join'?'Join LDF':'Update profile'}}</h2>
<label>Full name<input v-model="form.name" required minlength="2" maxlength="60"></label><label>Username<input v-model="form.username" required pattern="[A-Za-z0-9_]{3,20}"></label><label>Email<input type="email" v-model="form.email" required></label>
<label v-if="page==='join'">Password (8 or more characters)<input type="password" v-model="form.password" required minlength="8" maxlength="72"></label>
<label>Profile picture<input type="file" accept="image/*" @change="upload($event,form,'avatar')"></label><img v-if="form.avatar" class="avatar" :src="form.avatar" alt="Preview">
<label>Department<select v-model="form.dept" required><option v-for="d in c.departments">{{d.name}}</option></select></label><label>Reason for joining<textarea v-model="form.reason" required minlength="10" maxlength="500"></textarea></label><button>{{page==='join'?'Send application':'Save profile'}}</button></form>

<template v-if="page==='dashboard'&&me&&me.status==='approved'"><h2>Members directory</h2><div class="grid"><div class="card" v-for="m in members"><img class="avatar" :src="m.avatar||'/logo.svg'" alt=""><h3>{{m.name}}</h3>{{m.rank}}, {{m.dept}}<br>{{m.designation}}</div></div></template>

<template v-if="page==='admin'&&me&&me.role==='admin'"><h2>Command console</h2><p>{{users.length}} accounts, {{users.filter(u=>u.status==='pending').length}} pending requests</p>
<button @click="edit={...blankUser()}">Add member</button>
<form v-if="edit" class="form card" @submit.prevent="saveUser(edit)"><label v-for="k in ['name','username','email','designation']">{{k}}<input v-model="edit[k]" :required="k!=='designation'"></label><label v-if="!edit.id">Password<input type="password" v-model="edit.password" required minlength="8"></label>
<label>Department<select v-model="edit.dept" required><option v-for="d in c.departments">{{d.name}}</option></select></label><label v-if="edit.id">Rank<select v-model="edit.rank"><option v-for="r in c.ranks">{{r.name}}</option></select></label><label v-if="!edit.id">Note<input v-model="edit.reason" required minlength="10"></label><label>Photo<input type="file" accept="image/*" @change="upload($event,edit,'avatar')"></label><button>Save member</button><button type="button" class="alt" @click="edit=null">Cancel</button></form>
<div class="grid"><div class="card" v-for="u in users"><h3>{{u.name}}</h3>{{u.email}}<br>{{u.status}}, {{u.rank}}, {{u.dept}}<p>{{u.reason}}</p><button v-if="u.status!=='approved'" @click="status(u,'approved')">Approve</button><button v-if="u.status==='pending'" class="alt" @click="status(u,'rejected')">Reject</button><button class="alt" @click="edit={...u}">Edit</button><button v-if="u.id!==me.id" class="alt" @click="remove(u)">Remove</button></div></div>
<h2>Website content</h2><select v-model="section" @change="pick" aria-label="Section"><option v-for="(v,k) in c">{{k}}</option></select>
<template v-if="draft"><button v-if="Array.isArray(draft)" class="alt" @click="add">Add entry</button>
<div class="card" v-for="(o,i) in (Array.isArray(draft)?draft:[draft])"><label v-for="(v,k) in o">{{k}}<input v-if="k==='photo'" type="file" accept="image/*" @change="upload($event,o,k)"><textarea v-else v-model="o[k]" rows="2"></textarea></label><button v-if="Array.isArray(draft)" class="alt" @click="draft.splice(i,1)">Delete entry</button></div>
<button @click="publish">Publish changes</button></template></template>
</main>
<footer><a class="btn" :href="share" target="_blank" rel="noopener">Share on WhatsApp</a><p>The Lesbian Defense Force is a fictional organization created for entertainment among friends. It has no military or government status.</p></footer>
</template>`
}).mixin({methods:{blankUser:blank}}).mount('#app');
