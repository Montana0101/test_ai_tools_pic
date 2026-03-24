/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sparkles, ShieldCheck, ShieldAlert, RefreshCw, User, FileText, Send, Copy, CheckCircle2, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [userId, setUserId] = useState<string | null>(null);
  const [toolId, setToolId] = useState<string | null>(null);
  const [launchData, setLaunchData] = useState<{ user: any, tool: any } | null>(null);
  const [pointsInfo, setPointsInfo] = useState<{ currentIntegral: number, consumedIntegral: number } | null>(null);
  
  const [imageKeyword, setImageKeyword] = useState<string>('');
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'validating' | 'generating' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // 1. Parse 'userId' and 'toolId' from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const uId = params.get('userId');
    const tId = params.get('toolId');
    const initialContent = params.get('content');
    
    if (uId) setUserId(uId);
    if (tId) setToolId(tId);
    if (initialContent) setImageKeyword(initialContent);
  }, []);

  // 1.1 Launch Phase: Fetch user and tool info on load
  useEffect(() => {
    const fetchLaunchInfo = async () => {
      if (!userId || !toolId) return;
      
      setStatus('loading');
      try {
        const response = await fetch('/api/tool/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, toolId })
        });
        const result = await response.json();
        
        if (response.ok && result.success) {
          setLaunchData(result.data);
          setStatus('idle');
        } else {
          setStatus('error');
          setErrorMessage(result.error || "无法加载工具信息");
        }
      } catch (error) {
        console.error("Launch failed:", error);
        setStatus('error');
        setErrorMessage("连接启动接口失败");
      }
    };

    fetchLaunchInfo();
  }, [userId, toolId]);

  // 1.2 Auto-trigger generation if params are present and launch succeeded
  useEffect(() => {
    if (userId && toolId && launchData && imageKeyword && status === 'idle' && !generatedImageUrl) {
      handleGenerate();
    }
  }, [userId, toolId, launchData, imageKeyword, status, generatedImageUrl]);

  const handleCopy = () => {
    if (generatedImageUrl) {
      navigator.clipboard.writeText(generatedImageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // 2. The Core Action: Validate then Generate
  const handleGenerate = async () => {
    if (!userId || !toolId) {
      setStatus('error');
      setErrorMessage("缺少必要的参数：userId 或 toolId。请通过正确的链接访问。");
      return;
    }

    setStatus('validating');
    setErrorMessage('');
    setPointsInfo(null);

    try {
      // Step A: 调用后端代理接口进行积分校验 (扣费)
      const verifyResponse = await fetch('/api/tool/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, toolId })
      });
      
      const verifyData = await verifyResponse.json();

      if (verifyResponse.status !== 200 || !verifyData.valid) {
        setStatus('error');
        setErrorMessage(verifyData.error || "SaaS 验证失败：访问被拒绝。");
        return;
      }

      // 记录积分变动信息
      if (verifyData.data) {
        setPointsInfo({
          currentIntegral: verifyData.data.currentIntegral,
          consumedIntegral: verifyData.data.consumedIntegral
        });
      }

      // Step B: Validation Passed -> Proceed to Generate Random Image
      setStatus('generating');
      
      // Simulate a small delay for "generating" feel
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const seed = imageKeyword.trim() || Math.random().toString(36).substring(7);
      const randomUrl = `https://picsum.photos/seed/${seed}/1200/800`;
      
      setGeneratedImageUrl(randomUrl);
      setStatus('success');

    } catch (error: any) {
      console.error("Process failed:", error);
      setStatus('error');
      setErrorMessage(error.message || "生成失败，请稍后重试。");
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-indigo-100">
      <main className="max-w-5xl mx-auto px-6 py-12 lg:py-20">
        <motion.header 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 text-center"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-bold uppercase tracking-widest mb-6 border border-indigo-100">
            <Sparkles className="w-3 h-3" />
            Random Image Generator
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold tracking-tight mb-4">随机图片生成器</h1>
          <p className="text-zinc-500 max-w-lg mx-auto">
            输入关键词或直接点击，一键生成精美随机图片。
            <span className="block mt-1 text-xs text-zinc-400 italic">基于 SaaS 积分校验系统</span>
          </p>
        </motion.header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Control Panel */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-4 space-y-6"
          >
            {/* SaaS Info Card */}
            <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm">
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-5 flex items-center gap-2">
                <User className="w-3.5 h-3.5" />
                SaaS 访问信息
              </h2>
              
              {launchData ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-3 py-2 rounded-xl text-[11px] font-medium border border-emerald-100">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    工具已就绪
                  </div>
                  
                  <div className="space-y-3">
                    <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[11px] text-zinc-400">用户</span>
                        <span className="text-xs font-semibold">{launchData.user.name}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] text-zinc-400">企业</span>
                        <span className="text-xs font-semibold truncate max-w-[120px]">{launchData.user.enterprise}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[11px] text-zinc-400">工具</span>
                        <span className="text-xs font-semibold">{launchData.tool.name}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] text-zinc-400">单次消耗</span>
                        <span className="text-xs font-semibold text-indigo-600">{launchData.tool.integral} 积分</span>
                      </div>
                    </div>
                  </div>

                  {pointsInfo && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="p-3 rounded-xl bg-indigo-50 border border-indigo-100"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">本次消耗</span>
                        <span className="text-xs font-bold text-indigo-600">-{pointsInfo.consumedIntegral}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">剩余积分</span>
                        <span className="text-xs font-bold text-indigo-600">{pointsInfo.currentIntegral}</span>
                      </div>
                    </motion.div>
                  )}
                </div>
              ) : status === 'loading' ? (
                <div className="flex flex-col items-center justify-center py-8 space-y-3">
                  <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin" />
                  <p className="text-[11px] text-zinc-400">正在预加载...</p>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-center">
                  <ShieldAlert className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                  <p className="text-xs font-medium text-amber-700">缺少访问参数</p>
                </div>
              )}
            </div>

            {/* Input Card */}
            <div className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm">
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                图片关键词 (可选)
              </h2>
              <input 
                type="text"
                value={imageKeyword}
                onChange={(e) => setImageKeyword(e.target.value)}
                placeholder="例如：nature, tech, abstract..."
                className="w-full p-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
              />
              <button
                onClick={handleGenerate}
                disabled={status === 'validating' || status === 'generating'}
                className={`w-full mt-4 py-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg
                  ${status === 'error' 
                    ? 'bg-red-500 text-white hover:bg-red-600 shadow-red-100' 
                    : 'bg-zinc-900 text-white hover:bg-zinc-800 shadow-zinc-200 active:scale-[0.98]'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {status === 'validating' || status === 'generating' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {status === 'validating' ? '校验积分...' : status === 'generating' ? '正在获取图片...' : '立即生成图片'}
              </button>
              {errorMessage && (
                <p className="mt-3 text-[11px] text-red-500 text-center font-medium">{errorMessage}</p>
              )}
            </div>
          </motion.div>

          {/* Right: Result Area */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-8 h-full"
          >
            <div className="bg-white rounded-3xl border border-zinc-100 shadow-sm h-full flex flex-col min-h-[500px]">
              <div className="p-6 border-b border-zinc-50 flex justify-between items-center">
                <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  生成结果
                </h2>
                {generatedImageUrl && (
                  <button 
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 text-zinc-600 text-[11px] font-medium transition-colors"
                  >
                    {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? '已复制' : '复制链接'}
                  </button>
                )}
              </div>

              <div className="flex-1 p-8 overflow-y-auto max-h-[700px] flex items-center justify-center">
                <AnimatePresence mode="wait">
                  {generatedImageUrl ? (
                    <motion.div
                      key="result"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="w-full h-full flex items-center justify-center"
                    >
                      <img 
                        src={generatedImageUrl} 
                        alt="Random" 
                        referrerPolicy="no-referrer"
                        className="max-w-full max-h-full rounded-2xl shadow-2xl object-cover"
                      />
                    </motion.div>
                  ) : status === 'generating' ? (
                    <motion.div 
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center justify-center h-full py-20 space-y-6"
                    >
                      <div className="relative">
                        <div className="w-16 h-16 border-4 border-indigo-100 rounded-full animate-pulse"></div>
                        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                      </div>
                      <div className="text-center space-y-2">
                        <p className="text-sm font-bold text-zinc-900">正在获取图片</p>
                        <p className="text-xs text-zinc-400">正在从图库中为您挑选精美图片...</p>
                      </div>
                    </motion.div>
                  ) : (
                    <div key="empty" className="flex flex-col items-center justify-center h-full py-20 text-zinc-300">
                      <FileText className="w-12 h-12 mb-4 opacity-20" />
                      <p className="text-sm">等待生成内容...</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="mt-8 flex items-start gap-4 p-6 bg-white rounded-3xl border border-zinc-100">
              <div className="p-3 bg-indigo-50 rounded-2xl">
                <Info className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-bold text-zinc-900 mb-1">使用说明</h3>
                <p className="text-sm text-zinc-500 leading-relaxed">
                  本工具已集成 SaaS 积分系统。每次生成将消耗相应的积分。
                  生成的图片来自公开图库，您可以直接复制链接或保存图片。
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
