import React, { useState } from 'react';
import { PortalMode, RfqQuote, Supplier } from '../types/srm';
import { Check, FileSearch, Plus, ScanLine } from 'lucide-react';

interface SourcingOnboardingViewProps {
  portalMode: PortalMode;
  suppliers: Supplier[];
  rfqs: RfqQuote[];
  onAwardRfq: (rfqId: string) => void;
  onOnboardSupplier: (newSup: Supplier) => void;
}

interface OcrExtractionResult {
  docType: string;
  companyName: string;
  creditCode: string;
  certNumber: string;
  expiryDate: string;
  daysRemaining: number;
  riskHint: string;
}

const SAMPLE_DOCS: Record<string, OcrExtractionResult> = {
  iatf: {
    docType: 'IATF 16949:2016 汽车质量管理体系证书',
    companyName: '江阴恒盛精密冲压有限公司',
    creditCode: '91320281MA1T49027F',
    certNumber: 'IATF-CN-2026-5508',
    expiryDate: '2028-04-20',
    daysRemaining: 502,
    riskHint: '有效期内（502 天），满足关键件双审准入资质要求',
  },
  expiring: {
    docType: '危险化学品安全生产许可证（临期预警样本）',
    companyName: '宏泰化工溶剂科技有限公司',
    creditCode: '91370500765201948K',
    certNumber: 'WH-SD-2024-0912',
    expiryDate: '2026-12-22',
    daysRemaining: 17,
    riskHint: '距离到期仅剩 17 天（< 30 天红线），准入流自动阻断并要求上传换证回执',
  },
};

export const SourcingOnboardingView: React.FC<SourcingOnboardingViewProps> = ({
  portalMode,
  suppliers,
  rfqs,
  onAwardRfq,
  onOnboardSupplier,
}) => {
  const [selectedRfqCode, setSelectedRfqCode] = useState<string>('全部');
  const [ocrPreset, setOcrPreset] = useState<'iatf' | 'expiring'>('iatf');
  const [ocrScanning, setOcrScanning] = useState(false);
  const [ocrResult, setOcrResult] = useState<OcrExtractionResult | null>(SAMPLE_DOCS.iatf);

  const [companyName, setCompanyName] = useState('江阴恒盛精密冲压有限公司');
  const [industry, setIndustry] = useState<Supplier['industry']>('汽车零部件');
  const [region, setRegion] = useState('江苏 · 江阴');
  const [primaryCategory, setPrimaryCategory] = useState('电池托盘精密冲压件');
  const [isKeyComponent, setIsKeyComponent] = useState(true);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const rfqCodes = ['全部', ...Array.from(new Set(rfqs.map((r) => r.rfqCode)))];
  const visibleRfqs =
    selectedRfqCode === '全部' ? rfqs : rfqs.filter((r) => r.rfqCode === selectedRfqCode);

  const potentialSuppliers = suppliers.filter(
    (s) => s.state === '潜在' || s.state === '认证'
  );

  const runOcrSimulation = (preset: 'iatf' | 'expiring') => {
    setOcrPreset(preset);
    setOcrScanning(true);
    setTimeout(() => {
      const data = SAMPLE_DOCS[preset];
      setOcrResult(data);
      setCompanyName(data.companyName);
      setOcrScanning(false);
    }, 320);
  };

  const handleSubmitOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    const expiryDays = ocrResult?.daysRemaining ?? 365;
    const newSup: Supplier = {
      id: `sup-${Date.now()}`,
      code: `VC-NEW-${String(suppliers.length + 1).padStart(3, '0')}`,
      name: companyName.trim(),
      shortName: companyName.trim().slice(0, 4),
      industry,
      region,
      state: expiryDays < 30 ? '潜在' : isKeyComponent ? '认证' : '潜在',
      tierLevel: '准入评审',
      singleSourceShare: 0,
      annualSpendWan: 0,
      safetyStockDays: 14,
      leadTimeDays: 20,
      scores: {
        quality: 84,
        cost: 86,
        delivery: 85,
        service: 84,
        dppm: 320,
        otif: 92,
        costReductionPct: 3.0,
        eightDClosureHours: 48,
      },
      riskLevel: expiryDays < 30 ? '黄警' : '正常',
      riskImpactScore: 40,
      riskProbabilityScore: expiryDays < 30 ? 68 : 25,
      lastAuditScore: 0,
      quotaPct: 0,
      monthlyOtifHistory: [90, 91, 91, 92, 92, 92],
      primaryCategory,
      contactPerson: '准入自助填报联系人',
      creditCode: ocrResult?.creditCode ?? '91320000MA1000000X',
      certificates: [
        {
          id: `cert-${Date.now()}`,
          name: ocrResult?.docType ?? '企业合规体系认证',
          code: ocrResult?.certNumber ?? 'CERT-2026-NEW',
          issuer: '权威第三方机构',
          expiryDate: ocrResult?.expiryDate ?? '2027-12-31',
          daysRemaining: expiryDays,
          mandatory: true,
          verified: expiryDays >= 30,
        },
      ],
    };
    onOnboardSupplier(newSup);
    setSubmittedNotice(
      `已提交准入申请并自动路由至「${isKeyComponent ? '关键件质量+采购双审流' : '标准件快速审批流'}」，新主体已进入寻源生命周期池。`
    );
  };

  return (
    <div className="space-y-6">
      {/* Portal context banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          当前门户视角：
          <span className="font-semibold text-slate-900 ml-1">
            {portalMode === 'buyer'
              ? '采购端寻源管控视图（可比价定标与审批分流）'
              : '供应商端自助注册与资质填报门户（隔离数据视图）'}
          </span>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          潜在/认证池在途供应商：{potentialSuppliers.length} 家
        </div>
      </div>

      {/* RFQ Horizontal Comparison Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              RFQ 寻源横向比价与审批分流矩阵
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              对比单价、模具摊销、交期、账期与资质完整度，按物料属性走差异化审批流
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {rfqCodes.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedRfqCode(code)}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                  selectedRfqCode === code
                    ? 'bg-[#1E3A5F] text-white font-medium'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4 whitespace-nowrap">RFQ 编号 / 寻源物料</th>
                <th className="py-3 px-3 whitespace-nowrap">报价供应商</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">含税单价 (¥)</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">MOQ / 交期</th>
                <th className="py-3 px-3 whitespace-nowrap text-right">模具费 (万)</th>
                <th className="py-3 px-3 whitespace-nowrap">资质完整度切片</th>
                <th className="py-3 px-3 whitespace-nowrap">差异化审批路由</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">状态与定标</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visibleRfqs.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="font-mono text-xs text-slate-500">{r.rfqCode}</div>
                    <div className="font-medium text-slate-900">{r.materialName}</div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700">{r.supplierName}</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#1E3A5F]">
                    {r.unitPriceCny.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-right text-xs tabular-nums text-slate-600">
                    {r.moq} / {r.leadTimeDays}天
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                    {r.toolingCostWan}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            r.certCompletenessPct === 100 ? 'bg-emerald-600' : 'bg-amber-500'
                          }`}
                          style={{ width: `${r.certCompletenessPct}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums text-slate-600">
                        {r.certCompletenessPct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                    {r.approvalRoute}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {r.status === '已定标' ? (
                      <span className="text-xs font-medium text-emerald-700">已定标</span>
                    ) : portalMode === 'buyer' ? (
                      <button
                        type="button"
                        onClick={() => onAwardRfq(r.id)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md"
                      >
                        选定授标
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">{r.status}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Self-service Onboarding + OCR Scanner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* OCR Scanner Simulation */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                OCR 资质证照识别与有效期自动校验
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                自动提取统一社会信用代码、证书编号及有效期，临期证照自动触发准入拦截
              </p>
            </div>
            <ScanLine className="w-5 h-5 text-[#1E3A5F] shrink-0" />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runOcrSimulation('iatf')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                ocrPreset === 'iatf'
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              模拟扫描：IATF 16949 有效证照
            </button>
            <button
              type="button"
              onClick={() => runOcrSimulation('expiring')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                ocrPreset === 'expiring'
                  ? 'bg-amber-700 text-white border-amber-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              模拟扫描：临期危化证（触发拦截）
            </button>
          </div>

          {/* Document Scan Preview Canvas */}
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
            {ocrScanning ? (
              <div className="py-8 text-center text-xs text-slate-500">
                正在解析证照结构化字段与印章校验...
              </div>
            ) : ocrResult ? (
              <>
                <div className="flex items-center justify-between text-xs border-b border-slate-200 pb-2">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <FileSearch className="w-4 h-4 text-[#1E3A5F]" />
                    {ocrResult.docType}
                  </span>
                  <span className="font-mono text-slate-500">{ocrResult.certNumber}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500">识别主体名称</div>
                    <div className="font-medium text-slate-900 mt-0.5">{ocrResult.companyName}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">统一社会信用代码</div>
                    <div className="font-mono text-slate-900 mt-0.5">{ocrResult.creditCode}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">证照有效期至</div>
                    <div className="font-mono font-semibold text-slate-900 mt-0.5">
                      {ocrResult.expiryDate}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">剩余天数倒计时</div>
                    <div
                      className={`font-mono font-semibold tabular-nums mt-0.5 ${
                        ocrResult.daysRemaining < 30 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {ocrResult.daysRemaining} 天
                    </div>
                  </div>
                </div>
                <div
                  className={`p-2.5 rounded-md text-xs ${
                    ocrResult.daysRemaining < 30
                      ? 'bg-amber-50 text-amber-900 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  }`}
                >
                  合规判定：{ocrResult.riskHint}
                </div>
              </>
            ) : null}
          </div>
        </div>

        {/* Self-service Onboarding Form */}
        <form
          onSubmit={handleSubmitOnboarding}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              供应商自助准入填报与差异化审批流
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              提交后按物料风险属性自动分流至标准快速流或关键件 SQE + 采购双审流
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2 space-y-1">
              <label className="block font-medium text-slate-700">企业法定名称</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-medium text-slate-700">所属行业分类</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value as Supplier['industry'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="汽车零部件">汽车零部件</option>
                <option value="电子元器件">电子元器件</option>
                <option value="跨境快消">跨境快消</option>
                <option value="化工材料">化工材料</option>
                <option value="机械加工">机械加工</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-medium text-slate-700">所在区域</label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="block font-medium text-slate-700">拟准入主供物料</label>
              <input
                type="text"
                value={primaryCategory}
                onChange={(e) => setPrimaryCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <div>
              <div className="font-medium text-slate-800">是否为核心/高风险关键物料？</div>
              <div className="text-slate-500 mt-0.5">
                当前路由：{isKeyComponent ? '关键件双审流（SQE现场审厂 + 采购总监审批）' : '标准快速审批流（资质核验即入池）'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsKeyComponent(!isKeyComponent)}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
                isKeyComponent ? 'bg-[#1E3A5F] text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {isKeyComponent ? '关键件双审' : '标准快速流'}
            </button>
          </div>

          {submittedNotice && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <Check className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{submittedNotice}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>提交准入建档并触发审批流</span>
          </button>
        </form>
      </div>
    </div>
  );
};
