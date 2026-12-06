import {
  CircuitBreakerThresholds,
  GradeTier,
  LifecycleState,
  QCDDWeights,
  Supplier,
} from '../types/srm';

export function computeQcddScore(supplier: Supplier, weights: QCDDWeights): number {
  const totalWeight = weights.quality + weights.cost + weights.delivery + weights.service;
  if (totalWeight <= 0) return 0;
  const raw =
    (supplier.scores.quality * weights.quality +
      supplier.scores.cost * weights.cost +
      supplier.scores.delivery * weights.delivery +
      supplier.scores.service * weights.service) /
    totalWeight;
  return Number(raw.toFixed(1));
}

export function computeGrade(score: number, supplier: Supplier, thresholds: CircuitBreakerThresholds): GradeTier {
  if (
    supplier.state === '冻结' ||
    supplier.state === '淘汰' ||
    supplier.scores.dppm >= thresholds.freezeDppmLimit ||
    score < thresholds.minPassScore - 15
  ) {
    return 'D';
  }
  if (score >= 90 && supplier.scores.otif >= 95) return 'A';
  if (score >= 80) return 'B';
  if (score >= thresholds.minPassScore) return 'C';
  return 'D';
}

export function getQuotaRecommendation(grade: GradeTier): {
  deltaLabel: string;
  requires8D: boolean;
  policyNote: string;
} {
  switch (grade) {
    case 'A':
      return {
        deltaLabel: '+15% 优先配额',
        requires8D: false,
        policyNote: '授予免检/抽检降频资格，优先承接新品 RFQ 寻源份额',
      };
    case 'B':
      return {
        deltaLabel: '维持基准配额',
        requires8D: false,
        policyNote: '季度常规评审，鼓励参与联合降本（VA/VE）项目',
      };
    case 'C':
      return {
        deltaLabel: '-20% 限采预警',
        requires8D: true,
        policyNote: '强制发起 8D 整改，同步激活二供比价与产能切分预案',
      };
    case 'D':
      return {
        deltaLabel: '停单 / 熔断冻结',
        requires8D: true,
        policyNote: '锁定新 PO 下发，切换备选供应商并启动退出清算评审',
      };
  }
}

export function evaluateStateTransition(
  supplier: Supplier,
  targetState: LifecycleState,
  score: number,
  thresholds: CircuitBreakerThresholds
): { allowed: boolean; reason: string } {
  if (supplier.state === targetState) {
    return { allowed: false, reason: '供应商已处于该生命周期状态。' };
  }

  const hasExpiredMandatoryCert = supplier.certificates.some(
    (c) => c.mandatory && c.daysRemaining <= 0
  );

  if (targetState === '合格') {
    if (supplier.state === '潜在') {
      return { allowed: false, reason: '状态机禁止跨级：必须先经过「认证」准入审厂环节。' };
    }
    if (supplier.state === '淘汰') {
      return { allowed: false, reason: '已淘汰供应商不可直接恢复合格，须重新走潜在准入。' };
    }
    if (hasExpiredMandatoryCert) {
      return { allowed: false, reason: '拦截：存在已过期强制性资质证书，不可转为合格。' };
    }
    if (score < thresholds.minPassScore) {
      return {
        allowed: false,
        reason: `拦截：当前 QCDD 得分 ${score} 低于准入门槛 ${thresholds.minPassScore} 分。`,
      };
    }
    return { allowed: true, reason: '满足资质有效且 QCDD 达标条件，允许激活为合格供应商。' };
  }

  if (targetState === '认证') {
    if (supplier.state === '潜在' || supplier.state === '冻结') {
      return { allowed: true, reason: '允许进入/重启现场审厂与样品 PPAP 认证流程。' };
    }
    return { allowed: false, reason: '仅「潜在」或「冻结」复审状态可转入「认证」阶段。' };
  }

  if (targetState === '冻结') {
    if (supplier.state === '淘汰') {
      return { allowed: false, reason: '已淘汰主体不可回退至冻结状态。' };
    }
    return { allowed: true, reason: '可执行风控熔断冻结，立即阻断新增 PO 协同。' };
  }

  if (targetState === '淘汰') {
    if (supplier.state === '冻结' || supplier.state === '合格' || supplier.state === '认证') {
      return { allowed: true, reason: '已完成在途清账评估，可执行永久淘汰归档。' };
    }
    return { allowed: true, reason: '潜在池剔除归档。' };
  }

  return { allowed: false, reason: '潜在状态仅用于新建准入初始化。' };
}

export function computeHHI(shares: number[]): number {
  return Math.round(shares.reduce((acc, s) => acc + s * s, 0));
}

export function estimateDisruptionDays(
  safetyStockDays: number,
  leadTimeDays: number,
  altQualificationDays: number,
  recoveryFactor = 1.0
): { netGapDays: number; severity: string } {
  const effectiveRecovery = Math.round(
    Math.min(leadTimeDays * 1.4, altQualificationDays) * recoveryFactor
  );
  const netGapDays = Math.max(0, effectiveRecovery - safetyStockDays);
  const severity =
    netGapDays >= 20 ? '极高断链敞口' : netGapDays >= 7 ? '中度缺口预警' : '安全库存可缓冲';
  return { netGapDays, severity };
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const bom = mimeType.includes('csv') ? '\uFEFF' : '';
  const blob = new Blob([bom + content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
