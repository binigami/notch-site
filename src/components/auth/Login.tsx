import {useState} from 'react';
import {afterPreviewSignIn,authAdapter} from '../../lib/auth/adapter';
import './studio.css';

export default function Login(){
  const [name,setName]=useState('');
  const [error,setError]=useState('');
  async function enter(value?:string){
    try {
      await authAdapter.signInPreview(value);
      location.assign(afterPreviewSignIn(location.search));
    } catch {
      setError('Use a name with letters, numbers, spaces, dots, underscores or hyphens and allow browser storage.');
    }
  }
  return <div className="studio login-route">
    <section className="login-frame">
      <p className="studio-label">LOCAL PROFILE</p>
      <h1>Guest Preview</h1>
      <p className="studio-lede">Stored locally in this browser only — no account or password required</p>
      <div className="login-card">
        <form className="studio-form" onSubmit={e=>{e.preventDefault();void enter(name);}}>
          <div><label htmlFor="display-name">Local Display Name</label>
            <div className="input-wrap"><input id="display-name" required maxLength={48} autoComplete="off"
              value={name} onChange={e=>setName(e.target.value)}/></div>
            <p className="field-note">Use the same name to reopen your drafts. Anyone using this browser can access them.</p>
          </div>
          <button className="studio-button studio-primary">Open local profile</button>
          <button type="button" className="studio-button" onClick={()=>void enter()}>Continue as guest</button>
          {error && <p role="alert">{error}</p>}
        </form>
      </div>
    </section>
  </div>;
}
