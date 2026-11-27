import React,{createContext,useContext,useEffect,useState} from 'react';
import {Routes,Route,Navigate,Link,useNavigate,useParams} from 'react-router-dom';
import api from './api';

const AuthContext=createContext(null);
const useAuth=()=>useContext(AuthContext);
function AuthProvider({children}) {
  const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('user'))}catch{return null}});
  const login=(data)=>{localStorage.setItem('token',data.token);localStorage.setItem('user',JSON.stringify(data.user));setUser(data.user)};
  const logout=()=>{localStorage.removeItem('token');localStorage.removeItem('user');setUser(null)};
  useEffect(()=>{if(localStorage.getItem('token')) api.get('/auth/me').then(r=>{setUser(r.data.user);localStorage.setItem('user',JSON.stringify(r.data.user))}).catch(logout)},[]);
  return <AuthContext.Provider value={{user,login,logout}}>{children}</AuthContext.Provider>;
}
function Protected({roles,children}){const {user}=useAuth();if(!user)return <Navigate to="/login" replace/>;return roles.includes(user.role)?children:<Navigate to="/" replace/>}
function Layout({children}){
  const {user,logout}=useAuth(),nav=useNavigate();
  return <>
    <header className="topbar">
      <Link to="/" className="brand"><span className="brand-mark">S</span><span className="brand-copy"><strong>Store <em>Ratings</em></strong><small>LOCAL BUSINESS, BETTER RATED</small></span></Link>
      <nav className="top-nav">
        {user&&<>
          {user.role==='SYSTEM_ADMIN'&&<Link className="nav-link" to="/admin">Dashboard</Link>}
          {user.role==='NORMAL_USER'&&<Link className="nav-link" to="/stores">Explore stores</Link>}
          {user.role==='STORE_OWNER'&&<Link className="nav-link" to="/owner">My store</Link>}
          <span className="nav-divider"/>
          <span className="account-chip"><span className="account-avatar">{user.name?.charAt(0).toUpperCase()}</span><span className="account-info"><b>{user.name}</b><small>{user.role.replaceAll('_',' ')}</small></span></span>
          <Link className="nav-link" to="/password">Password</Link>
          <button className="logout-button" onClick={()=>{logout();nav('/login')}}>Sign out <span aria-hidden="true">↗</span></button>
        </>}
      </nav>
    </header>
    <main className={user?'app-main':'auth-main'}>{children}</main>
    <footer className="site-footer"><span>© {new Date().getFullYear()} Store Ratings</span><span>Community-powered local discovery</span></footer>
  </>;
}
function AuthShowcase({signup=false}){
  return <aside className="auth-showcase">
    <div className="showcase-brand"><span className="showcase-mark">S</span><span>STORE <b>RATINGS</b></span></div>
    <div className="showcase-copy">
      <span className="eyebrow">A LITTLE MORE LOCAL</span>
      <h2>{signup?<>Your next favorite<br/><span>starts right here.</span></>:<>Local favorites.<br/><span>Real experiences.</span></>}</h2>
      <p>{signup?'Join a community sharing honest ratings and discovering the stores around them.':'A trusted place to discover great stores, share honest ratings and grow your business.'}</p>
    </div>
    <div className="showcase-visual" aria-hidden="true">
      <div className="rating-card"><span className="rating-icon">✦</span><div><small>COMMUNITY RATING</small><strong>4.9 <span>/ 5</span></strong><div className="rating-stars">★★★★★</div></div><span className="rating-trend">↗ 12%</span></div>
      <div className="community-card"><div className="avatar-stack"><span>M</span><span>A</span><span>J</span><span>+</span></div><div><strong>Good things travel</strong><small>by word of community</small></div></div>
    </div>
    <div className="showcase-foot"><span><i/> Built on real experiences</span><span>01 <b>/</b> 03</span></div>
  </aside>;
}
function Login(){
  const {login}=useAuth(),nav=useNavigate();
  const [form,setForm]=useState({email:'',password:''}),[error,setError]=useState('');
  async function submit(e){e.preventDefault();setError('');try{const {data}=await api.post('/auth/login',form);login(data);nav('/')}catch(e){setError(e.response?.data?.message||'Login failed')}}
  return <section className="auth-layout">
    <AuthShowcase/>
    <div className="auth-panel"><div className="auth-box">
      <span className="eyebrow">WELCOME BACK</span><h1>Sign in</h1><p className="auth-subtitle">Your stores and insights are right where you left them.</p>
      <form onSubmit={submit}><Field label="Email address" type="email" value={form.email} onChange={v=>setForm({...form,email:v})}/><Field label="Password" type="password" value={form.password} onChange={v=>setForm({...form,password:v})}/><Error>{error}</Error><button className="auth-submit">Continue <span aria-hidden="true">→</span></button></form>
      <p className="auth-switch">New to Store Ratings? <Link to="/signup">Create an account <span aria-hidden="true">→</span></Link></p>
      <div className="secure-note"><span>✦</span> One secure login for every role</div>
    </div></div>
  </section>;
}
function Signup(){
  const nav=useNavigate();const [f,s]=useState({name:'',email:'',address:'',password:''}),[err,se]=useState('');
  async function submit(e){e.preventDefault();try{await api.post('/auth/signup',f);nav('/login')}catch(e){se(e.response?.data?.errors?.map(x=>x.msg).join(', ')||e.response?.data?.message||'Signup failed')}}
  return <section className="auth-layout signup-layout">
    <AuthShowcase signup/>
    <div className="auth-panel"><div className="auth-box">
      <span className="eyebrow">JOIN THE COMMUNITY</span><h1>Create account</h1><p className="auth-subtitle">A few details, then you’re ready to explore.</p>
      <form onSubmit={submit}><Field label="Full name · 20–60 characters" value={f.name} onChange={v=>s({...f,name:v})}/><Field label="Email address" type="email" value={f.email} onChange={v=>s({...f,email:v})}/><Field label="Address · up to 400 characters" value={f.address} onChange={v=>s({...f,address:v})}/><Field label="Password · 8–16 chars, uppercase + special" type="password" value={f.password} onChange={v=>s({...f,password:v})}/><Error>{err}</Error><button className="auth-submit">Create account <span aria-hidden="true">→</span></button></form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in <span aria-hidden="true">→</span></Link></p>
      <div className="secure-note"><span>✦</span> Your information stays protected</div>
    </div></div>
  </section>;
}
function Field({label,value,onChange,type='text'}){return <label className="field">{label}<input type={type} value={value} onChange={e=>onChange(e.target.value)} required/></label>}
function Error({children}){return children?<p className="error">{children}</p>:null}
function Home(){const {user}=useAuth();if(!user)return <Navigate to="/login"/>;if(user.role==='SYSTEM_ADMIN')return <Navigate to="/admin"/>;if(user.role==='STORE_OWNER')return <Navigate to="/owner"/>;return <Navigate to="/stores"/>}
function Password(){const [f,s]=useState({currentPassword:'',newPassword:''}),[msg,m]=useState('');async function submit(e){e.preventDefault();try{const r=await api.patch('/auth/password',f);m(r.data.message)}catch(e){m(e.response?.data?.message||'Could not update password')}}return <section className="card narrow"><h1>Change password</h1><form onSubmit={submit}><Field label="Current password" type="password" value={f.currentPassword} onChange={v=>s({...f,currentPassword:v})}/><Field label="New password (8–16; uppercase + special character)" type="password" value={f.newPassword} onChange={v=>s({...f,newPassword:v})}/><button>Update password</button></form><p>{msg}</p></section>}
function useLoad(url){const [data,setData]=useState(null),[error,setError]=useState('');const [reload,setReload]=useState(0);useEffect(()=>{api.get(url).then(r=>setData(r.data)).catch(e=>setError(e.response?.data?.message||'Unable to load data'))},[url,reload]);return {data,error,refresh:()=>setReload(x=>x+1)}}
function Admin(){
  const {data:stats,error:statsError}=useLoad('/admin/dashboard');
  const [users,setUsers]=useState([]),[stores,setStores]=useState([]);
  const [filters,sf]=useState({name:'',email:'',address:'',role:''});
  const [feedback,setFeedback]=useState({text:'',error:false}),[loadError,setLoadError]=useState('');
  const [userForm,suf]=useState({name:'',email:'',address:'',password:'',role:'NORMAL_USER',storeName:'',storeEmail:'',storeAddress:''});
  const [storeForm,ssf]=useState({name:'',email:'',address:'',ownerId:''});
  async function load(){
    const userQuery=new URLSearchParams(filters);
    const storeQuery=new URLSearchParams({search:filters.name,email:filters.email,address:filters.address});
    const [u,s]=await Promise.all([api.get('/admin/users?'+userQuery),api.get('/admin/stores?'+storeQuery)]);
    setUsers(u.data.users);setStores(s.data.stores);
  }
  async function refreshLists(){
    try{await load();setLoadError('')}
    catch(e){setLoadError(e.response?.data?.message||'Unable to load users and stores.')}
  }
  useEffect(()=>{refreshLists()},[filters]);
  async function createUser(e){
    e.preventDefault();
    try{
      await api.post('/admin/users',userForm);
      setFeedback({text:'User created.',error:false});
      suf({name:'',email:'',address:'',password:'',role:'NORMAL_USER',storeName:'',storeEmail:'',storeAddress:''});
      await refreshLists();
    }catch(e){setFeedback({text:e.response?.data?.message||'Could not create user.',error:true})}
  }
  async function createStore(e){
    e.preventDefault();
    try{await api.post('/admin/stores',storeForm);setFeedback({text:'Store created.',error:false});await refreshLists()}
    catch(e){setFeedback({text:e.response?.data?.message||'Could not create store.',error:true})}
  }
  return <>
    <h1>Administrator dashboard</h1>
    <div className="stats">{[['Users',stats?.users],['Stores',stats?.stores],['Ratings',stats?.ratings]].map(x=><div className="stat card" key={x[0]}><span>{x[0]}</span><strong>{x[1]??'—'}</strong></div>)}</div>
    {statsError&&<Error>{statsError}</Error>}
    {feedback.text&&<p className={feedback.error?'error':'success'}>{feedback.text}</p>}
    {loadError&&<Error>{loadError}</Error>}
    <div className="grid">
      <section className="card"><h2>Add user</h2><form onSubmit={createUser}>
        <Field label="Name (20–60)" value={userForm.name} onChange={v=>suf({...userForm,name:v})}/>
        <Field label="Email" type="email" value={userForm.email} onChange={v=>suf({...userForm,email:v})}/>
        <Field label="Address (max 400)" value={userForm.address} onChange={v=>suf({...userForm,address:v})}/>
        <Field label="Password (8–16; uppercase + special)" type="password" value={userForm.password} onChange={v=>suf({...userForm,password:v})}/>
        <label className="field">Role<select value={userForm.role} onChange={e=>suf({...userForm,role:e.target.value})}><option value="NORMAL_USER">Normal user</option><option value="SYSTEM_ADMIN">System administrator</option><option value="STORE_OWNER">Store owner</option></select></label>
        {userForm.role==='STORE_OWNER'&&<><Field label="Store name" value={userForm.storeName} onChange={v=>suf({...userForm,storeName:v})}/><Field label="Store email" type="email" value={userForm.storeEmail} onChange={v=>suf({...userForm,storeEmail:v})}/><Field label="Store address (max 400)" value={userForm.storeAddress} onChange={v=>suf({...userForm,storeAddress:v})}/></>}
        <button>Create user</button>
      </form></section>
      <section className="card"><h2>Add store</h2><form onSubmit={createStore}>
        <Field label="Store name" value={storeForm.name} onChange={v=>ssf({...storeForm,name:v})}/>
        <Field label="Store email" type="email" value={storeForm.email} onChange={v=>ssf({...storeForm,email:v})}/>
        <Field label="Address (max 400)" value={storeForm.address} onChange={v=>ssf({...storeForm,address:v})}/>
        <Field label="Owner user ID (optional)" value={storeForm.ownerId} onChange={v=>ssf({...storeForm,ownerId:v})}/>
        <button>Create store</button>
      </form></section>
    </div>
    <section className="card"><h2>Users</h2>
      <div className="filters">{Object.keys(filters).map(k=>k==='role'
        ?<select aria-label="Filter role" key={k} value={filters[k]} onChange={e=>sf({...filters,[k]:e.target.value})}><option value="">All roles</option><option value="SYSTEM_ADMIN">System administrator</option><option value="NORMAL_USER">Normal user</option><option value="STORE_OWNER">Store owner</option></select>
        :<input aria-label={`Filter ${k}`} key={k} placeholder={'Filter '+k} value={filters[k]} onChange={e=>sf({...filters,[k]:e.target.value})}/>)}</div>
      <DataTable headers={['Name','Email','Address','Role','Details']} rows={users.map(u=>[u.name,u.email,u.address,u.role,<Link to={`/admin/users/${u.id}`}>View</Link>])}/>
    </section>
    <section className="card"><h2>Stores</h2><DataTable headers={['Name','Email','Address','Average rating']} rows={stores.map(s=>[s.name,s.email,s.address,s.rating])}/></section>
  </>;
}
function DataTable({headers,rows,sortValues}){
  const [sort,setSort]=useState({column:-1,direction:'asc'});
  const getValue=(rowIndex,column)=>{
    const value=sortValues?.[rowIndex]?.[column]??rows[rowIndex][column];
    return React.isValidElement(value)?value.props.children??'':value??'';
  };
  const orderedRows=rows.map((row,index)=>({row,index}));
  if(sort.column>=0)orderedRows.sort((a,b)=>{
    const first=getValue(a.index,sort.column),second=getValue(b.index,sort.column);
    const firstNumber=Number(first),secondNumber=Number(second);
    const numeric=first!==''&&second!==''&&Number.isFinite(firstNumber)&&Number.isFinite(secondNumber);
    const comparison=numeric?firstNumber-secondNumber:String(first).localeCompare(String(second),undefined,{numeric:true,sensitivity:'base'});
    return sort.direction==='asc'?comparison:-comparison;
  });
  function toggleSort(column){
    setSort(current=>current.column===column?{column,direction:current.direction==='asc'?'desc':'asc'}:{column,direction:'asc'});
  }
  return <div className="tablewrap"><table>
    <thead><tr>{headers.map((h,index)=><th key={h} scope="col" aria-sort={sort.column===index?(sort.direction==='asc'?'ascending':'descending'):'none'}>
      {h==='Details'?h:<button type="button" className="table-sort" onClick={()=>toggleSort(index)} aria-label={`Sort by ${h}`}>{h}<span aria-hidden="true">{sort.column===index?(sort.direction==='asc'?'↑':'↓'):'↕'}</span></button>}
    </th>)}</tr></thead>
    <tbody>{orderedRows.map(({row,index})=><tr key={index}>{row.map((value,column)=><td key={column}>{value}</td>)}</tr>)}</tbody>
  </table>{!rows.length&&<p className="muted">No records found.</p>}</div>;
}
function UserDetail(){const {id}=requireParams();const {data,error}=useLoad('/admin/users/'+id);return <section className="card"><h1>User details</h1>{error&&<Error>{error}</Error>}{data?.user&&<><p><b>Name:</b> {data.user.name}</p><p><b>Email:</b> {data.user.email}</p><p><b>Address:</b> {data.user.address}</p><p><b>Role:</b> {data.user.role}</p>{data.user.role==='STORE_OWNER'&&<p><b>Store rating:</b> {data.user.store_rating}</p>}</>}</section>}
function requireParams(){return useParams()}
function Stores(){const {data,error}=useLoad('/stores');const [search,s]=useState('');const [values,v]=useState({});const [msg,m]=useState('');const list=(data?.stores||[]).filter(x=>(x.name+' '+x.address).toLowerCase().includes(search.toLowerCase()));async function rate(id){try{await api.post(`/stores/${id}/ratings`,{rating:Number(values[id])});m('Rating saved.');window.location.reload()}catch(e){m(e.response?.data?.message||'Unable to save rating')}}return <><h1>Registered stores</h1><section className="card"><input placeholder="Search by store name or address" value={search} onChange={e=>s(e.target.value)}/><p className="success">{msg}</p><div className="storegrid">{list.map(x=><article className="card store" key={x.id}><h2>{x.name}</h2><p>{x.address}</p><p>Overall rating: <b>{x.overall_rating}</b> / 5</p><p>Your submitted rating: <b>{x.user_rating??'Not rated'}</b></p><div className="rate"><select value={values[x.id]??x.user_rating??''} onChange={e=>v({...values,[x.id]:e.target.value})}><option value="" disabled>Choose 1–5</option>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select><button disabled={!values[x.id]&&!x.user_rating} onClick={()=>rate(x.id)}>{x.user_rating?'Update rating':'Submit rating'}</button></div></article>)}</div>{error&&<Error>{error}</Error>}</section></>}
function Owner(){const {data,error}=useLoad('/owner/dashboard');const ratings=data?.ratings||[];const sortValues=ratings.map(r=>[r.name,r.email,Number(r.rating),new Date(r.updated_at).getTime()]);return <><h1>Store owner dashboard</h1>{error&&<Error>{error}</Error>}{data?.store&&<section className="card"><h2>{data.store.name}</h2><p>{data.store.address}</p><p>Average rating: <strong>{data.average_rating} / 5</strong></p><h2>Users who rated this store</h2><DataTable headers={['User name','Email','Rating','Updated']} rows={ratings.map(r=>[r.name,r.email,r.rating,new Date(r.updated_at).toLocaleString()])} sortValues={sortValues}/></section>}{data&&!data.store&&<p>No store is linked to this owner account.</p>}</>}
export default function App(){return <AuthProvider><Layout><Routes><Route path="/login" element={<Login/>}/><Route path="/signup" element={<Signup/>}/><Route path="/" element={<Home/>}/><Route path="/password" element={<Protected roles={['SYSTEM_ADMIN','NORMAL_USER','STORE_OWNER']}><Password/></Protected>}/><Route path="/admin" element={<Protected roles={['SYSTEM_ADMIN']}><Admin/></Protected>}/><Route path="/admin/users/:id" element={<Protected roles={['SYSTEM_ADMIN']}><UserDetail/></Protected>}/><Route path="/stores" element={<Protected roles={['NORMAL_USER']}><Stores/></Protected>}/><Route path="/owner" element={<Protected roles={['STORE_OWNER']}><Owner/></Protected>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></Layout></AuthProvider>}
