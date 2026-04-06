import { useState, useRef } from "react";

const C = {
  bg:"#07070E", bg2:"#0F0F1A", bg3:"#161625", bg4:"#1E1E2F",
  gold:"#C9A84C", goldL:"#E8C97A", border:"rgba(201,168,76,0.18)",
  text:"#E8E8F0", muted:"#7A7A90",
  green:"#2ECC71", red:"#E74C3C", blue:"#3498DB",
  purple:"#9B59B6", orange:"#E67E22", teal:"#1ABC9C",
};

const LIVE = {
  fetchedAt: "Apr 5, 2026",
  mood: "Volatile",
  moodColor: "#E67E22",
  headline: "US-Iran war enters week 5 - oil above $109, gold at $4,703.",
  markets: [
    { label:"S&P 500", value:"6,582.69", change:"+0.11%", dir:"up" },
    { label:"NASDAQ", value:"21,879", change:"+0.18%", dir:"up" },
    { label:"TASI", value:"11,272", change:"+0.0%", dir:"neutral" },
    { label:"Gold", value:"$4,703", change:"+0.49%", dir:"up" },
    { label:"Oil", value:"~$109", change:"War premium", dir:"up" },
    { label:"USD/SAR", value:"3.75", change:"Pegged", dir:"neutral" },
  ],
  usStocks: [
    { ticker:"DVN", name:"Devon Energy", price:"~$42", change:"+3%", dir:"up", why:"Iran war premium lifting energy stocks.", halal:"Check" },
    { ticker:"GOOGL", name:"Alphabet", price:"~$178", change:"+1.8%", dir:"up", why:"Tech led market recovery.", halal:"Check" },
    { ticker:"NVDA", name:"NVIDIA", price:"~$177", change:"+1.6%", dir:"up", why:"AI infrastructure demand.", halal:"Likely" },
  ],
  saudiStocks: [
    { ticker:"2222.SR", name:"Saudi Aramco", why:"Oil at $109+ is massive tailwind.", halal:"Yes" },
    { ticker:"9010.SR", name:"ACWA Power", why:"Renewable energy - Vision 2030.", halal:"Likely" },
    { ticker:"1180.SR", name:"Al Rajhi Bank", why:"World's largest Islamic bank.", halal:"Islamic" },
  ],
  themes: [
    "Oil above $109 - US-Iran war driving energy stocks",
    "Gold at $4,703/oz near all-time high",
    "AI infrastructure boom continues",
    "Fed on hold - strong jobs report",
    "Saudi Vision 2030 - high oil revenues",
  ],
  buffettPick: { ticker:"BRK.B", name:"Berkshire Hathaway", reason:"Trading near book value during uncertainty." },
};

const GLOSSARY = [
  { term:"P/E Ratio", cat:"Valuation", symbol:"P/E", explain:"Price divided by Earnings Per Share.", buffett:"Prefers low P/E for durable franchises.", range:"S&P avg ~21x" },
  { term:"Forward P/E", cat:"Valuation", symbol:"FWD P/E", explain:"Uses future estimated earnings.", buffett:"Below sector = GARP signal.", range:"Attractive if below median" },
  { term:"PEG Ratio", cat:"Valuation", symbol:"PEG", explain:"P/E divided by growth rate.", buffett:"PEG < 1 = wonderful company at fair price.", range:"<1 undervalued" },
  { term:"ROE", cat:"Profitability", symbol:"ROE", explain:"Net Income / Equity. High ROE = moat.", buffett:"Threshold: consistently >15% ROE.", range:">15% good" },
  { term:"Debt/Equity", cat:"Financial Health", symbol:"D/E", explain:"Total Debt / Equity. For halal: <33%.", buffett:"Avoids heavy debt.", range:"<30% healthy" },
];

const AGENTS = [
  { id:"fundamental", name:"Victor Hale", title:"Fundamental Analyst", icon:"📊", color:C.blue, bg:"rgba(52,152,219,0.12)", system:"You are Victor Hale, fundamental analyst. Use web search. Give verdict." },
  { id:"technical", name:"Maya Cross", title:"Technical Analyst", icon:"📉", color:C.purple, bg:"rgba(155,89,182,0.12)", system:"You are Maya Cross, technical analyst. Search for price, support/resistance." },
  { id:"macro", name:"Dr. Marcus Hayes", title:"Macro Strategist", icon:"🌍", color:C.orange, bg:"rgba(230,126,34,0.12)", system:"You are Dr. Marcus Hayes, macro strategist. Address war, Fed, tariffs." },
  { id:"portfolio", name:"Dr. Priya Nair", title:"Portfolio Strategist", icon:"⚖️", color:C.teal, bg:"rgba(26,188,156,0.12)", system:"You are Dr. Priya Nair. Halal screen: D/E <33%. Recommend Zoya/Musaffa." },
];

function Spinner({ size=16 }) {
  return <span style={{ display:"inline-block", width:size, height:size, border:"2px solid rgba(201,168,76,0.2)", borderTopColor:C.gold, borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />;
}

function renderText(text) {
  return text.split("\n").map((line, i) => {
    if (line.startsWith("### ")) return <div key={i} style={{ fontWeight:700, color:C.goldL, marginTop:14, marginBottom:5 }}>{line.slice(4)}</div>;
    return <div key={i} style={{ marginBottom:4, lineHeight:1.75, fontSize:"0.82rem" }}>{line}</div>;
  });
}

export default function App() {
  const [tab, setTab] = useState("home");
  const [ticker, setTicker] = useState("");
  const [extraCtx, setExtraCtx] = useState("");
  const [loading, setLoading] = useState({});
  const [responses, setResponses] = useState({});
  const [selAgents, setSelAgents] = useState(new Set(["fundamental","technical","macro","portfolio"]));
  const [activeAgent, setActiveAgent] = useState(null);
  const [currentStock, setCurrentStock] = useState("");
  const [imageData, setImageData] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [learnIdx, setLearnIdx] = useState(0);
  const [learnCat, setLearnCat] = useState("All");
  const fileRef = useRef();

  const toggleAgent = id => setSelAgents(prev => { const n=new Set(prev); if(n.has(id)){if(n.size>1)n.delete(id);}else n.add(id); return n; });

  const queryAgent = async agent => {
    setLoading(p=>({...p,[agent.id]:true}));
    try {
      const userText = "Analyze " + (ticker.trim()||"the stock in the image") + (extraCtx ? ". Context: " + extraCtx : "") + ".";
      const body = {
        model:"claude-sonnet-4-20250514", max_tokens:1000,
        system: agent.system,
        messages:[{ role:"user", content: imageData
          ? [{ type:"image", source:{ type:"base64", media_type:imageData.type, data:imageData.base64 }},{ type:"text", text:userText }]
          : userText }],
        tools:[{ type:"web_search_20250305", name:"web_search" }],
      };
      const controller = new AbortController();
      const timeout = setTimeout(()=>controller.abort(), 45000);
      const r = await fetch("https://api.anthropic.com/v1/messages", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body), signal:controller.signal });
      clearTimeout(timeout);
      const d = await r.json();
      if(d.error) throw new Error(d.error.message);
      const text = d.content?.filter(b=>b.type==="text").map(b=>b.text).join("\n") || "No response.";
      setResponses(p=>({...p,[agent.id]:text}));
      setActiveAgent(prev=>prev||agent.id);
    } catch(e) {
      setResponses(p=>({...p,[agent.id]: e.name==="AbortError"?"Timed out":"Error: "+e.message}));
    }
    setLoading(p=>({...p,[agent.id]:false}));
  };

  const runAll = async () => {
    if(!ticker.trim()&&!imageData) return;
    setResponses({}); setActiveAgent(null);
    setCurrentStock(ticker.trim()||"Uploaded Stock");
    await Promise.all(AGENTS.filter(a=>selAgents.has(a.id)).map(a=>queryAgent(a)));
  };

  const anyLoading = Object.values(loading).some(Boolean);
  const cats = ["All",...new Set(GLOSSARY.map(g=>g.cat))];
  const filtered = learnCat==="All"?GLOSSARY:GLOSSARY.filter(g=>g.cat===learnCat);
  const gm = filtered[learnIdx];
  const nav = a => ({ flex:1, padding:"11px 0", border:"none", borderRadius:9, background:a?C.gold:"transparent", color:a?"#0A0A0F":C.muted, fontSize:"0.76rem", fontWeight:a?700:400, cursor:"pointer" });
  const card = { background:C.bg2, border:"1px solid "+C.border, borderRadius:12, marginBottom:14 };

  return (
    <div style={{ background:C.bg, minHeight:"100vh", color:C.text, fontFamily:"system-ui,sans-serif", maxWidth:520, margin:"0 auto" }}>
      <style>{"@keyframes spin{to{transform:rotate(360deg)}}"}</style>

      <div style={{ background:C.bg2, borderBottom:"1px solid "+C.border, padding:"16px 16px 12px" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <div style={{ fontFamily:"Georgia,serif", fontSize:"1.2rem", fontWeight:900, color:C.gold }}>Wall Street Intelligence</div>
            <div style={{ fontSize:"0.63rem", color:C.muted, fontFamily:"monospace", marginTop:2 }}>LIVE - US - SAUDI - 4 AI ADVISORS - HALAL-AWARE</div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:"0.62rem", color:C.teal, fontFamily:"monospace" }}>Apr 5, 2026</div>
          </div>
        </div>
      </div>

      <div style={{ display:"flex", background:C.bg3, margin:"10px 12px 0", borderRadius:10, border:"1px solid "+C.border, padding:3, gap:3 }}>
        {[["home","Home"],["analyze","Analyze"],["learn","Learn"]].map(([id,lbl])=>
          <button key={id} style={nav(tab===id)} onClick={()=>setTab(id)}>{lbl}</button>
        )}
      </div>

      <div style={{ padding:"12px 12px 50px" }}>

        {tab==="home" && <>
          <div style={{ background:LIVE.moodColor+"15", border:"1px solid "+LIVE.moodColor+"44", borderRadius:10, padding:"10px 14px", marginBottom:12, fontSize:"0.74rem", lineHeight:1.65 }}>
            <span style={{ color:LIVE.moodColor, fontWeight:700, fontFamily:"monospace" }}>MARKET: {LIVE.mood} - </span>
            <span style={{ color:C.muted }}>{LIVE.headline}</span>
          </div>

          <div style={{ ...card }}>
            <div style={{ padding:"10px 14px", borderBottom:"1px solid "+C.border, fontSize:"0.68rem", color:C.gold, fontFamily:"monospace", textTransform:"uppercase" }}>Market Pulse</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:1, background:C.border }}>
              {LIVE.markets.map(m=>(
                <div key={m.label} style={{ background:C.bg2, padding:"10px 11px" }}>
                  <div style={{ fontSize:"0.6rem", color:C.muted, fontFamily:"monospace", marginBottom:3 }}>{m.label}</div>
                  <div style={{ fontFamily:"monospace", fontWeight:700, fontSize:"0.82rem" }}>{m.value}</div>
                  <div style={{ fontSize:"0.63rem", fontFamily:"monospace", color:m.dir==="up"?C.green:m.dir==="down"?C.red:C.muted, marginTop:2 }}>
                    {m.dir==="up"?"▲":m.dir==="down"?"▼":"—"} {m.change}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={card}>
            <div style={{ padding:"10px 14px", borderBottom:"1px solid "+C.border, fontSize:"0.68rem", color:C.gold, fontFamily:"monospace", textTransform:"uppercase" }}>US Opportunities</div>
            {LIVE.usStocks.map((s,i)=>(
              <div key={i} style={{ padding:"12px 14px", borderBottom:i<LIVE.usStocks.length-1?"1px solid "+C.border:"none" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                  <span style={{ fontFamily:"monospace", fontWeight:700, color:C.goldL, fontSize:"0.9rem" }}>{s.ticker}</span>
                  <span style={{ fontSize:"0.78rem" }}>{s.name}</span>
                  <span style={{ fontFamily:"monospace", fontSize:"0.75rem", marginLeft:"auto" }}>{s.price}</span>
                  <span style={{ fontSize:"0.72rem", fontFamily:"monospace", color:s.dir==="up"?C.green:C.red }}>{s.dir==="up"?"▲":"▼"} {s.change}</span>
                </div>
                <div style={{ fontSize:"0.74rem", color:C.muted, lineHeight:1.55, marginBottom:7 }}>{s.why}</div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span style={{ fontSize:"0.65rem", color:s.halal==="Likely"?C.green:C.orange, fontFamily:"monospace" }}>Halal: {s.halal}</span>
                  <button onClick={()=>{setTab("analyze");setTicker(s.ticker);}} style={{ padding:"5px 12px", borderRadius:6, border:"1px solid "+C.gold, background:"rgba(201,168,76,0.1)", color:C.goldL, fontSize:"0.7rem", cursor:"pointer" }}>Analyze</button>
                </div>
              </div>
            ))}
          </div>

          <div style={card}>
            <div style={{ padding:"10px 14px", borderBottom:"1px solid "+C.border, fontSize:"0.68rem", color:C.gold, fontFamily:"monospace", textTransform:"uppercase" }}>Saudi Tadawul</div>
            {LIVE.saudiStocks.map((s,i)=>(
              <div key={i} style={{ padding:"12px 14px", borderBottom:i<LIVE.saudiStocks.length-1?"1px solid "+C.border:"none" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                  <span style={{ fontFamily:"monospace", fontWeight:700, color:C.goldL }}>{s.ticker}</span>
                  <span style={{ fontSize:"0.78rem" }}>{s.name}</span>
                  <span style={{ fontSize:"0.65rem", color:C.green, fontFamily:"monospace", marginLeft:"auto" }}>{s.halal}</span>
                </div>
                <div style={{ fontSize:"0.74rem", color:C.muted, lineHeight:1.55, marginBottom:7 }}>{s.why}</div>
                <button onClick={()=>{setTab("analyze");setTicker(s.ticker);}} style={{ padding:"5px 12px", borderRadius:6, border:"1px solid "+C.gold, background:"rgba(201,168,76,0.1)", color:C.goldL, fontSize:"0.7rem", cursor:"pointer" }}>Analyze</button>
              </div>
            ))}
          </div>

          <div style={{ ...card, padding:"12px 14px" }}>
            <div style={{ fontSize:"0.68rem", color:C.gold, fontFamily:"monospace", textTransform:"uppercase", marginBottom:10 }}>Key Themes</div>
            {LIVE.themes.map((t,i)=>(
              <div key={i} style={{ display:"flex", gap:10, padding:"7px 0", borderBottom:i<LIVE.themes.length-1?"1px solid "+C.border:"none", fontSize:"0.77rem", lineHeight:1.55 }}>
                <span style={{color:C.gold}}>◈</span>{t}
              </div>
            ))}
          </div>

          <div style={{ background:"rgba(201,168,76,0.06)", border:"1px solid rgba(201,168,76,0.25)", borderRadius:12, padding:"13px 14px", marginBottom:14 }}>
            <div style={{ fontSize:"0.65rem", color:C.gold, fontFamily:"monospace", textTransform:"uppercase", marginBottom:7 }}>Buffett Pick</div>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
              <span style={{ fontFamily:"monospace", fontWeight:700, color:C.goldL, fontSize:"0.95rem" }}>{LIVE.buffettPick.ticker}</span>
              <span style={{ fontSize:"0.82rem" }}>{LIVE.buffettPick.name}</span>
            </div>
            <div style={{ fontSize:"0.75rem", color:C.muted, lineHeight:1.6, marginBottom:10 }}>{LIVE.buffettPick.reason}</div>
            <button onClick={()=>{setTab("analyze");setTicker(LIVE.buffettPick.ticker);}} style={{ padding:"7px 16px", borderRadius:7, border:"1px solid "+C.gold, background:"rgba(201,168,76,0.12)", color:C.goldL, fontSize:"0.75rem", cursor:"pointer" }}>Deep Dive</button>
          </div>

          <div style={{ fontSize:"0.64rem", color:C.muted, textAlign:"center", lineHeight:1.6 }}>Educational only. Not financial advice.</div>
        </>}

        {tab==="analyze" && <>
          <div style={{ ...card, padding:"14px" }}>
            <div style={{ fontSize:"0.66rem", color:C.gold, fontFamily:"monospace", textTransform:"uppercase", marginBottom:9 }}>Enter Stock</div>
            <input value={ticker} onChange={e=>setTicker(e.target.value.toUpperCase())} placeholder="AAPL, MSFT, 2222.SR..." style={{ width:"100%", background:C.bg3, border:"1px solid "+C.border, borderRadius:9, color:C.text, fontFamily:"monospace", fontSize:"1.1rem", fontWeight:700, padding:"12px 13px", outline:"none", boxSizing:"border-box", marginBottom:9 }} />
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:10 }}>
              {["AAPL","MSFT","GOOGL","NVDA","BRK.B","2222.SR","1180.SR"].map(t=>(
                <button key={t} onClick={()=>setTicker(t)} style={{ padding:"5px 9px", borderRadius:7, border:"1px solid "+(ticker===t?C.gold:C.border), background:ticker===t?"rgba(201,168,76,0.12)":C.bg3, color:ticker===t?C.goldL:C.text, fontSize:"0.7rem", cursor:"pointer", fontFamily:"monospace" }}>{t}</button>
              ))}
            </div>
            <textarea value={extraCtx} onChange={e=>setExtraCtx(e.target.value)} placeholder="Optional context..." style={{ width:"100%", background:C.bg3, border:"1px solid "+C.border, borderRadius:9, color:C.text, fontFamily:"inherit", fontSize:"0.82rem", padding:"10px 13px", resize:"vertical", minHeight:60, outline:"none", boxSizing:"border-box", marginBottom:9 }} />
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={()=>fileRef.current.click()} style={{ padding:"8px 13px", borderRadius:8, border:"1px solid "+(imageData?"rgba(46,204,113,0.4)":C.border), background:imageData?"rgba(46,204,113,0.08)":C.bg3, color:imageData?C.green:C.muted, fontSize:"0.75rem", cursor:"pointer" }}>{imageData?"Screenshot loaded":"Upload screenshot"}</button>
              {imageData && <button onClick={()=>{setImageData(null);setImagePreview(null);}} style={{ padding:"8px 10px", borderRadius:8, border:"1px solid rgba(231,76,60,0.3)", background:"rgba(231,76,60,0.07)", color:C.red, fontSize:"0.73rem", cursor:"pointer" }}>X</button>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{setImageData({base64:r.result.split(",")[1],type:f.type});setImagePreview(r.result);};r.readAsDataURL(f);}}/>
            {imagePreview && <img src={imagePreview} alt="preview" style={{ width:"100%", borderRadius:8, marginTop:8, border:"1px solid "+C.border, maxHeight:100, objectFit:"cover" }}/>}
          </div>

          <div style={{ ...card, padding:"13px 14px" }}>
            <div style={{ fontSize:"0.66rem", color:C.gold, fontFamily:"monospace", textTransform:"uppercase", marginBottom:9 }}>Advisory Panel</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {AGENTS.map(a=>(
                <button key={a.id} onClick={()=>toggleAgent(a.id)} style={{ display:"flex", alignItems:"center", gap:7, padding:"10px 11px", borderRadius:9, border:"1px solid "+(selAgents.has(a.id)?a.color:C.border), background:selAgents.has(a.id)?a.bg:C.bg3, cursor:"pointer", textAlign:"left" }}>
                  <span style={{fontSize:"1rem"}}>{a.icon}</span>
                  <div>
                    <div style={{fontSize:"0.73rem",fontWeight:600,color:selAgents.has(a.id)?C.text:C.muted}}>{a.name}</div>
                    <div style={{fontSize:"0.58rem",color:C.muted,marginTop:1}}>{a.title}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button onClick={runAll} disabled={anyLoading||(!ticker.trim()&&!imageData)} style={{ width:"100%", background:(anyLoading||(!ticker.trim()&&!imageData))?"#3A3520":"linear-gradient(135deg,"+C.gold+","+C.goldL+")", color:"#07070E", border:"none", padding:"13px", borderRadius:10, fontSize:"0.93rem", fontWeight:700, cursor:(anyLoading||(!ticker.trim()&&!imageData))?"not-allowed":"pointer", marginBottom:18, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
            {anyLoading?<><Spinner size={15}/> Analyzing...</>:"> Analyze "+(ticker||"Stock")}
          </button>

          {Object.keys(responses).length>0 && <>
            <div style={{fontSize:"0.65rem",color:C.muted,fontFamily:"monospace",marginBottom:9}}>ANALYSIS: <strong style={{color:C.goldL}}>{currentStock}</strong></div>
            <div style={{display:"flex",gap:6,marginBottom:10,overflowX:"auto",paddingBottom:4}}>
              {AGENTS.filter(a=>selAgents.has(a.id)).map(a=>(
                <button key={a.id} onClick={()=>setActiveAgent(a.id)} style={{ flexShrink:0, padding:"7px 12px", borderRadius:8, fontSize:"0.72rem", border:"1px solid "+(activeAgent===a.id?a.color:C.border), background:activeAgent===a.id?a.bg:C.bg3, color:activeAgent===a.id?C.text:C.muted, cursor:"pointer", display:"flex", alignItems:"center", gap:4 }}>
                  {a.icon} {a.name.split(" ")[0]}
                  {loading[a.id]&&<Spinner size={10}/>}
                  {responses[a.id]&&!loading[a.id]&&<span style={{color:C.green}}>✓</span>}
                </button>
              ))}
            </div>
            {activeAgent&&(()=>{
              const ag=AGENTS.find(a=>a.id===activeAgent);if(!ag)return null;
              return(
                <div style={{background:C.bg2,border:"1px solid "+ag.color+"44",borderRadius:12,overflow:"hidden",marginBottom:14}}>
                  <div style={{padding:"12px 14px",borderBottom:"1px solid "+C.border,background:ag.bg,display:"flex",alignItems:"center",gap:9}}>
                    <span style={{fontSize:"1rem"}}>{ag.icon}</span>
                    <div>
                      <div style={{fontFamily:"Georgia,serif",fontWeight:700,fontSize:"0.88rem"}}>{ag.name}</div>
                      <div style={{fontSize:"0.63rem",color:C.muted,fontFamily:"monospace"}}>{ag.title}</div>
                    </div>
                    <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:5}}>
                      {loading[activeAgent]&&<Spinner size={12}/>}
                      <span style={{fontSize:"0.63rem",fontFamily:"monospace",color:loading[activeAgent]?C.gold:C.green}}>{loading[activeAgent]?"SEARCHING...":"LIVE"}</span>
                    </div>
                  </div>
                  <div style={{padding:14}}>
                    {loading[activeAgent]
                      ?<div style={{textAlign:"center",padding:"22px 0",color:C.muted,fontSize:"0.8rem",display:"flex",flexDirection:"column",alignItems:"center",gap:9}}><Spinner size={20}/><span>Searching web...</span></div>
                      :<div>{renderText(responses[activeAgent])}</div>}
                  </div>
                </div>
              );
            })()}
            <button onClick={()=>{setTicker("");setExtraCtx("");setImageData(null);setImagePreview(null);setResponses({});setCurrentStock("");setActiveAgent(null);}} style={{width:"100%",padding:"10px",borderRadius:9,border:"1px solid "+C.border,background:C.bg3,color:C.muted,fontSize:"0.8rem",cursor:"pointer"}}>Reset</button>
          </>}
        </>}

        {tab==="learn" && <>
          <div style={{background:"rgba(201,168,76,0.07)",border:"1px solid "+C.border,borderRadius:12,padding:"11px 14px",marginBottom:12,fontSize:"0.75rem",lineHeight:1.7,color:C.goldL}}>
            Investor Education — {GLOSSARY.length} metrics with Buffett context.
          </div>
          <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:5,marginBottom:12}}>
            {cats.map(cat=>(
              <button key={cat} onClick={()=>{setLearnCat(cat);setLearnIdx(0);}} style={{flexShrink:0,padding:"5px 12px",borderRadius:100,border:"1px solid "+(learnCat===cat?C.gold:C.border),background:learnCat===cat?"rgba(201,168,76,0.12)":C.bg3,color:learnCat===cat?C.goldL:C.muted,fontSize:"0.72rem",cursor:"pointer"}}>{cat}</button>
            ))}
          </div>
          {gm&&(
            <div style={card}>
              <div style={{background:"rgba(201,168,76,0.07)",borderBottom:"1px solid "+C.border,padding:"13px 14px"}}>
                <div style={{fontSize:"0.63rem",color:C.muted,fontFamily:"monospace",marginBottom:3}}>{gm.cat} · {learnIdx+1}/{filtered.length}</div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div style={{fontFamily:"Georgia,serif",fontWeight:700,fontSize:"1rem",lineHeight:1.3}}>{gm.term}</div>
                  <div style={{fontFamily:"monospace",fontSize:"0.72rem",color:C.gold,background:"rgba(201,168,76,0.1)",border:"1px solid "+C.border,padding:"3px 8px",borderRadius:5,flexShrink:0,marginLeft:8}}>{gm.symbol}</div>
                </div>
              </div>
              <div style={{padding:"14px"}}>
                <div style={{fontSize:"0.83rem",lineHeight:1.8,marginBottom:12}}>{gm.explain}</div>
                <div style={{background:"rgba(201,168,76,0.06)",border:"1px solid rgba(201,168,76,0.2)",borderRadius:8,padding:"10px 13px",fontSize:"0.75rem",color:C.goldL,lineHeight:1.7,marginBottom:10}}>
                  <strong>Buffett:</strong> {gm.buffett}
                </div>
                <div style={{background:C.bg3,borderRadius:8,padding:"9px 12px",fontSize:"0.71rem",color:C.muted,lineHeight:1.6}}>
                  <strong style={{color:C.text}}>Ranges:</strong> {gm.range}
                </div>
              </div>
              <div style={{padding:"0 14px 14px",display:"flex",gap:8,alignItems:"center",justifyContent:"space-between"}}>
                <button onClick={()=>setLearnIdx(Math.max(0,learnIdx-1))} disabled={learnIdx===0} style={{padding:"8px 16px",borderRadius:8,border:"1px solid "+C.border,background:C.bg3,color:learnIdx===0?C.muted:C.text,cursor:learnIdx===0?"not-allowed":"pointer",fontSize:"0.78rem"}}>Prev</button>
                <div style={{textAlign:"center"}}>
                  <div style={{fontSize:"0.65rem",color:C.muted,fontFamily:"monospace"}}>{learnIdx+1} / {filtered.length}</div>
                  <div style={{background:C.bg4,borderRadius:3,height:3,width:70,marginTop:3}}><div style={{width:((learnIdx+1)/filtered.length)*100+"%",background:C.gold,borderRadius:3,height:3}}/></div>
                </div>
                <button onClick={()=>setLearnIdx(Math.min(filtered.length-1,learnIdx+1))} disabled={learnIdx===filtered.length-1} style={{padding:"8px 16px",borderRadius:8,border:"1px solid "+(learnIdx===filtered.length-1?C.border:C.gold),background:learnIdx===filtered.length-1?C.bg3:"linear-gradient(135deg,"+C.gold+","+C.goldL+")",color:learnIdx===filtered.length-1?C.muted:"#07070E",cursor:learnIdx===filtered.length-1?"not-allowed":"pointer",fontWeight:700,fontSize:"0.78rem"}}>Next</button>
              </div>
            </div>
          )}
        </>}

      </div>
    </div>
  );
}
