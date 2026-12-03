export const sections=['pair','spin','riddle','quiz','treasure','live','passport','awards','photos','inframeter','communications','gallery','countdown'];
export function registerVisibility({router,s,guard,save}){
 const view=()=>({revision:s.visibility?.revision??0,hidden:sections.filter(k=>s.visibility?.hidden?.includes(k))});
 router.get('/api/visibility',(q,r)=>r.json(view()));
 router.post('/api/visibility-admin',guard,async(q,r)=>{const v=view(),{revision,hidden}=q.body;if(revision!==v.revision)return r.status(409).json({error:'Configuración modificada; actualiza y vuelve a intentar'});if(!Array.isArray(hidden)||hidden.some(k=>!sections.includes(k)))return r.status(400).json({error:'Sección inválida'});s.visibility={revision:v.revision+1,hidden:sections.filter(k=>hidden.includes(k))};await save();return r.json(view())});
}
