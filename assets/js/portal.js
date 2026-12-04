(function(){
const state={context:null,active:null};
const $=(id)=>document.getElementById(id);
const esc=(v)=>String(v??'').replace(/[&<>'"]/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[c]));

function aplicarTema(theme){const b=document.body,btn=$('themeToggle');if(theme==='light'){b.classList.add('light-mode');if(btn)btn.textContent='Modo escuro';}else{b.classList.remove('light-mode');if(btn)btn.textContent='Modo claro';}localStorage.setItem('portalTheme',theme);}
function toggleTheme(){aplicarTema(document.body.classList.contains('light-mode')?'dark':'light');}

function showLoginView(which){$('loginForm').classList.toggle('hidden',which!=='login');$('forgotForm').classList.toggle('hidden',which!=='forgot');$('resetForm').classList.toggle('hidden',which!=='reset');}
function showLogin(msg){$('loginOverlay').style.display='flex';$('portal').style.display='none';$('logoutBtn').style.display='none';showLoginView('login');const e=$('erroLogin');if(msg){e.textContent=msg;e.style.display='block';}else{e.style.display='none';}}
function showForgotView(){$('loginOverlay').style.display='flex';$('portal').style.display='none';const m=$('forgotMsg');m.textContent='';m.className='admin-message';showLoginView('forgot');}
function showResetView(){$('loginOverlay').style.display='flex';$('portal').style.display='none';const m=$('resetMsg');m.textContent='';m.className='admin-message';showLoginView('reset');}
function showPortal(){$('loginOverlay').style.display='none';$('portal').style.display='block';$('logoutBtn').style.display='inline-block';}

async function log(action,entityType=null,entityId=null,details=null){try{const c=window.PortalSupabase.getClient();if(c)await c.rpc('portal_log_event',{p_action:action,p_entity_type:entityType,p_entity_id:entityId,p_details:details});}catch(e){console.warn('Log não registrado:',e.message);}}

function normalizePortalModules(modules,role){
const list=[...(modules||[])];
if(role?.is_admin && !list.some((m)=>m.codigo==='ativo'||m.codigo==='ativos')){
  list.push({id:'portal-ativo',codigo:'ativo',nome:'Ativo'});
}
return list;
}

function normalizePortalResources(modules,resources){
const list=[...(resources||[])];
const ativo=modules.find((m)=>m.codigo==='ativo'||m.codigo==='ativos');
list.forEach((r)=>{if(r.url==='https://plataforma-ativos.onrender.com/imoveis-venda')r.url='https://plataforma-ativos.onrender.com/dashboard';});
if(ativo && !list.some((r)=>r.module_id===ativo.id && (r.codigo==='ativo_sistema'||r.url==='https://plataforma-ativos.onrender.com/dashboard'))){
  list.push({
    module_id:ativo.id,
    codigo:'ativo_sistema',
    titulo:'Sistema de Ativo',
    subtitulo:'Imóveis à venda',
    url:'https://plataforma-ativos.onrender.com/dashboard',
    target:'_blank',
    ordem:1
  });
}
const rh=modules.find((m)=>m.codigo==='rh');
if(rh){
  const controlePonto=list.find((r)=>r.module_id===rh.id && String(r.titulo||'').trim().toLowerCase()==='controle de ponto');
  if(controlePonto){
    controlePonto.url='https://homolog.controle-ponto-proto.pages.dev/#painel';
    controlePonto.target='_blank';
  }else{
    list.push({
      module_id:rh.id,
      codigo:'rh_controle_ponto',
      titulo:'Controle de Ponto',
      subtitulo:'Sistema de Ponto',
      url:'https://homolog.controle-ponto-proto.pages.dev/#painel',
      target:'_blank',
      ordem:3
    });
  }
}
const indicadores=modules.find((m)=>m.codigo==='indicadores');
if(!indicadores)return list;

const cobranca=list.find((r)=>r.codigo==='ind_cobranca');
if(cobranca){
  cobranca.url='https://master-areiaana.github.io/sistema-simplificado-cobranca/';
  cobranca.target='_self';
}

if(!list.some((r)=>r.codigo==='ind_controle_caixas')){
  list.push({
    module_id:indicadores.id,
    codigo:'ind_controle_caixas',
    titulo:'Controle de Caixas',
    subtitulo:'Planilha de controle',
    url:'https://docs.google.com/spreadsheets/d/1lFmIpjsUEi8UjPvzpbf0RAaweYZUcLruYft0QTNOD5w/edit?usp=sharing',
    target:'_blank',
    ordem:9
  });
}

const painelDiretoria=list.find((r)=>r.codigo==='ind_painel_diretoria_topcon_bi');
if(painelDiretoria){
  painelDiretoria.titulo='Painel Diretoria Topcon BI';
  painelDiretoria.subtitulo='Zoho Analytics';
  painelDiretoria.url='https://analytics.zoho.com/workspace/1762700000040012018/view/1762700000230550749';
  painelDiretoria.target='_blank';
  painelDiretoria.ordem=10;
}else{
  list.push({
    module_id:indicadores.id,
    codigo:'ind_painel_diretoria_topcon_bi',
    titulo:'Painel Diretoria Topcon BI',
    subtitulo:'Zoho Analytics',
    url:'https://analytics.zoho.com/workspace/1762700000040012018/view/1762700000230550749',
    target:'_blank',
    ordem:10
  });
}

const painelDiretoria2Modulo=(painelDiretoria&&painelDiretoria.module_id)||(indicadores&&indicadores.id);
if(painelDiretoria2Modulo&&!list.some((r)=>r.codigo==='ind_painel_diretoria_topcon_bi_2')){
  list.push({
    module_id:painelDiretoria2Modulo,
    codigo:'ind_painel_diretoria_topcon_bi_2',
    titulo:'Painel Diretoria Topcon BI (2)',
    subtitulo:'Zoho Analytics · outra conta',
    url:'https://analytics.zoho.com/workspace/1762700000040012018/view/1762700000232186771',
    target:'_blank',
    ordem:10.5
  });
}

return list.sort((a,b)=>(a.ordem||0)-(b.ordem||0));
}

async function loadContext(){
const c=window.PortalSupabase.getClient();
const {data,error}=await c.rpc('portal_get_my_context');
if(error)throw error;
if(!data||data.authenticated===false){showLogin();return;}
if(!data.profile){showLogin('Seu usuário ainda não foi configurado no portal. Solicite liberação ao suporte.');return;}
if(data.profile.status!=='ativo'){showLogin('Seu acesso está inativo ou bloqueado. Solicite liberação ao suporte.');return;}
state.context=data;
$('userName').textContent=data.profile.nome||data.profile.username||data.profile.email;
$('userRole').textContent=data.role?.nome||'Sem perfil';
const modules=normalizePortalModules(data.modules,data.role);
const resources=normalizePortalResources(modules,data.resources||[]);
if(!modules.length){
  renderEmptyAccess();
  window.PortalV4?.desenhar([],[]);
  showPortal();
  await log('login_without_permissions');
  return;
}
renderMenu(modules);
renderSections(modules,resources);
window.PortalV4?.desenhar(modules,resources);
showPortal();
showSection(modules[0].codigo);
await log('login_ok');
}

function renderEmptyAccess(){
  $('mainMenu').innerHTML='';
  $('sectionsRoot').innerHTML='<div class="empty-card" style="text-align:center;margin-top:24px;"><strong>Nenhum acesso liberado para este usuário.</strong><br><span class="link-meta">Entre com o suporte e libere as abas/cards em Controle de Acessos &gt; Permissões por Usuário.</span></div>';
}
function groupResources(resources){return (resources||[]).reduce((acc,r)=>{acc[r.module_id]=acc[r.module_id]||[];acc[r.module_id].push(r);return acc;},{});}
function renderMenu(modules){$('mainMenu').innerHTML=modules.map((m,i)=>`<button class="menu-btn ${i===0?'active':''}" type="button" data-module="${esc(m.codigo)}">${esc(m.nome)}</button>`).join('');document.querySelectorAll('[data-module]').forEach(b=>b.onclick=()=>showSection(b.dataset.module));}
function renderSections(modules,resources){
const grouped=groupResources(resources);
$('sectionsRoot').innerHTML=modules.map((m,i)=>{
const cards=m.codigo==='admin'?'<div id="adminRoot"></div>':`<div class="grid">${(grouped[m.id]||[]).map(card).join('')||'<div class="empty-card">Nenhum recurso liberado nesta aba.</div>'}</div>`;
return `<section id="section-${esc(m.codigo)}" class="section ${i===0?'':'hidden'}"><div class="section-title">${esc(m.nome)}</div>${cards}</section>`;
}).join('');
document.querySelectorAll('[data-resource-code]').forEach(a=>a.onclick=()=>log('open_resource','portal_resources',null,{resource_code:a.dataset.resourceCode,title:a.dataset.resourceTitle}));
}
function card(r){return `<a class="link-card" target="${esc(r.target||'_blank')}" href="${esc(r.url)}" data-resource-code="${esc(r.codigo)}" data-resource-title="${esc(r.titulo)}"><div class="link-title">${esc(r.titulo)}</div><div class="link-meta">${esc(r.subtitulo||'')}</div></a>`;}
function showSection(code){state.active=code;document.querySelectorAll('.section').forEach(s=>s.classList.add('hidden'));const target=$(`section-${code}`);if(target)target.classList.remove('hidden');document.querySelectorAll('.menu-btn').forEach(b=>b.classList.toggle('active',b.dataset.module===code));if(code==='admin'&&window.PortalAdmin)window.PortalAdmin.mount(state.context);}

async function handleLogin(ev){ev.preventDefault();$('erroLogin').style.display='none';try{await window.PortalAuth.signIn($('email').value.trim().toLowerCase(),$('senha').value);await loadContext();}catch(e){const msg=e.message||'Não foi possível entrar.';$('erroLogin').textContent=msg.includes('Invalid login credentials')?'Usuário ou senha incorretos.':msg;$('erroLogin').style.display='block';}}
async function logout(){await log('logout');await window.PortalAuth.signOut();state.context=null;showLogin();}

async function handleForgotSubmit(ev){ev.preventDefault();const msg=$('forgotMsg');msg.className='admin-message';msg.textContent='Enviando...';const email=$('forgotEmail').value.trim().toLowerCase();try{await window.PortalAuth.requestPasswordReset(email);}catch(e){}msg.textContent='Se este e-mail estiver cadastrado, você receberá um link para redefinir sua senha.';msg.className='admin-message success';}

async function handleResetSubmit(ev){ev.preventDefault();const msg=$('resetMsg');const p1=$('novaSenha').value;const p2=$('confirmaSenha').value;if(p1.length<6){msg.textContent='A nova senha deve ter pelo menos 6 caracteres.';msg.className='admin-message error';return;}if(p1!==p2){msg.textContent='As senhas não conferem.';msg.className='admin-message error';return;}msg.className='admin-message';msg.textContent='Salvando...';try{await window.PortalAuth.updatePassword(p1);}catch(e){msg.textContent=e.message||'Não foi possível salvar a nova senha.';msg.className='admin-message error';return;}await window.PortalAuth.signOut();msg.textContent='Senha atualizada com sucesso. Faça login novamente.';msg.className='admin-message success';$('novaSenha').value='';$('confirmaSenha').value='';setTimeout(()=>showLogin(),1800);}

async function init(){
aplicarTema(localStorage.getItem('portalTheme')||'dark');
$('themeToggle').onclick=toggleTheme;
$('loginForm').onsubmit=handleLogin;
$('logoutBtn').onclick=logout;
$('forgotLinkBtn').onclick=showForgotView;
$('backToLoginBtn').onclick=()=>showLogin();
$('forgotForm').onsubmit=handleForgotSubmit;
$('resetForm').onsubmit=handleResetSubmit;
if(!window.PortalSupabase.isConfigured()){showLogin('Supabase ainda não foi configurado. Preencha assets/js/config.js.');return;}
const hash=window.location.hash||'';
const isRecovery=hash.includes('type=recovery');
const c=window.PortalSupabase.getClient();
if(c)c.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY')showResetView();});
if(isRecovery){showResetView();return;}
try{const session=await window.PortalAuth.getSession();if(session)await loadContext();else showLogin();}catch(e){showLogin(e.message||'Erro ao carregar sessão.');}
}

window.PortalApp={reload:loadContext,log};
document.addEventListener('DOMContentLoaded',init);
})();