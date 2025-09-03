import React from "react";
import { WeaponId } from "../experience/Weapon";

type Ammo = Record<WeaponId, number>;

export default function HUD({
  hp, armor, weapon, ammo, hasKey,
}: {
  hp: number; armor: number; weapon: WeaponId; ammo: Ammo; hasKey: boolean;
}) {
  const bar = (pct:number, color:string, maxW=180)=>(
    <div style={{width:maxW, height:10, background:"#222", border:"1px solid #444", borderRadius:3}}>
      <div style={{width:Math.max(0,Math.min(1,pct))*maxW, height:"100%", background:color}}/>
    </div>
  );
  return (
    <div style={{
      position:"fixed", left:12, bottom:12, color:"#ddd", font:'12px "Roboto", monospace',
      background:"#000a", padding:"10px 12px", border:"1px solid #333", borderRadius:8
    }}>
      <div style={{marginBottom:8}}>
        <div>Vida: {hp|0}%</div>
        {bar(hp/100, "#61d24a")}
      </div>
      <div style={{marginBottom:8}}>
        <div>Armadura: {armor|0}/50</div>
        {bar(armor/50, "#4ab0ff")}
      </div>
      <div style={{marginBottom:6}}>
        Arma: <b>{weapon.toUpperCase()}</b> &nbsp;|&nbsp; Munición: <b>{ammo[weapon] ?? 0}</b>
      </div>
      <div>Llave: <b style={{color:hasKey ? "#ffd24a" : "#888"}}>{hasKey ? "Sí" : "No"}</b></div>
      <div style={{marginTop:6, opacity:0.7}}>1 Pistola • 2 Escopeta • 3 Doble • 4 SMG</div>
    </div>
  );
}
