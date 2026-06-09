"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "endorse", type: "function", stateMutability: "nonpayable", inputs: [{ name: "target", type: "address" }, { name: "skill", type: "string" }, { name: "note", type: "string" }], outputs: [] },
  { name: "getEndorsement", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "endorser", type: "address" }, { name: "target", type: "address" }, { name: "skill", type: "string" }, { name: "note", type: "string" }, { name: "at", type: "uint256" }] }] },
  { name: "getReceived", type: "function", stateMutability: "view", inputs: [{ name: "u", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;

function Row({ id }: { id: bigint }) {
  const { data: e } = useReadContract({ address: ADDR, abi: ABI, functionName: "getEndorsement", args: [id] });
  if (!e) return null;
  return <div className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3"><div className="flex justify-between"><span className="text-sm font-bold text-blue-400">{e.skill}</span><span className="text-xs text-gray-600">from {fmt(e.endorser)}</span></div>{e.note && <p className="text-sm text-gray-400 mt-1">"{e.note}"</p>}</div>;
}

export default function App() {
  const { address, isConnected } = useAccount();
  const [lookup, setLookup] = useState("");
  const [form, setForm] = useState({ target: "", skill: "", note: "" });
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const target = (lookup.startsWith("0x") && lookup.length===42) ? lookup : (address || "");
  const { data: received, refetch: rR } = useReadContract({ address: ADDR, abi: ABI, functionName: "getReceived", args: target ? [target as `0x${string}`] : undefined, query: { enabled: !!target } });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rR(); reset(); setForm({target:"",skill:"",note:""}); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">👍</span><span className="font-bold text-lg">Arc Endorse</span><span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} endorsements</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-blue-400 to-cyan-500 bg-clip-text text-transparent">Endorse 👍</h1><p className="text-gray-400 text-sm mt-1">Vouch for someone's skills on-chain</p></div>
        {busy && <div className="text-center text-sm text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold">Endorse Someone</h2>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Their Address</label><input value={form.target} onChange={e=>setForm(f=>({...f,target:e.target.value}))} placeholder="0x..." className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-blue-500" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Skill</label><input value={form.skill} onChange={e=>setForm(f=>({...f,skill:e.target.value}))} placeholder="Solidity" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Note (optional)</label><input value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} placeholder="Great smart contract dev" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500" /></div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"endorse",args:[form.target as `0x${string}`,form.skill,form.note]})} disabled={!isConnected||busy||!form.target||!form.skill} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:opacity-90 disabled:opacity-40">{busy?"...":"👍 Endorse"}</button>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2"><span className="text-xs text-gray-500 uppercase tracking-wider">Endorsements for</span><input value={lookup} onChange={e=>setLookup(e.target.value)} placeholder={address ? "you (or paste 0x)" : "0x..."} className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm font-mono focus:outline-none" /></div>
          {received && received.length > 0 ? <div className="space-y-2">{received.slice().reverse().map(id => <Row key={id.toString()} id={id} />)}</div> : <p className="text-center text-gray-600 py-4 text-sm">No endorsements yet</p>}
        </div>
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
