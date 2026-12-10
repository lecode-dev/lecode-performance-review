'use client'

import { useState } from 'react'
import { useLang } from '@/lib/i18n'
import { DIMENSIONS, OPEN_QUESTIONS, fmt, tierOf } from '@/lib/domain'
import type { QuestionAnswer } from '@/lib/domain'
import { Icon } from '@/components/lecode/Icon'
import { ScoreChip } from '@/components/lecode/ScoreChip'
import { DecisionBanner } from '@/components/lecode/Decision'
import { Radar } from '@/components/lecode/Radar'
import type { CycleStatus, DimensionKey } from '@/lib/supabase/types'

interface ReviewDetailProps {
  cycleStatus: CycleStatus
  perspective: 'admin' | 'client' | 'contractor'
  selfAvg: number | null
  clientAvg: number | null
  finalScore: number | null
  selfDims: Record<DimensionKey, number> | null
  clientDims: Record<DimensionKey, number> | null
  selfDone: boolean
  clientDone: boolean
  selfOpen?: { strengths?: string; growth?: string; extra?: string } | null
  clientOpen?: { strengths?: string; growth?: string; extra?: string } | null
  selfAnswers?: QuestionAnswer[] | null
  clientAnswers?: QuestionAnswer[] | null
  clientName?: string
}

export function ReviewDetail({
  cycleStatus, perspective, selfAvg, clientAvg, finalScore,
  selfDims, clientDims, selfDone, clientDone, selfOpen, clientOpen,
  selfAnswers, clientAnswers, clientName,
}: ReviewDetailProps) {
  const { t } = useLang()
  const cycleClosed = cycleStatus === 'closed'

  let showSelf = true, showClient = true, blindReason: string | null = null
  if (perspective === 'client') {
    showSelf = cycleClosed
    if (!cycleClosed) blindReason = t('A auto-avaliação do contratado só fica visível após o encerramento do ciclo.')
  } else if (perspective === 'contractor') {
    showClient = cycleClosed
    if (!cycleClosed) blindReason = t('A avaliação do cliente só fica visível após o encerramento do ciclo, evitando viés na sua auto-avaliação.')
  }

  const bothVisible = showSelf && selfDone && showClient && clientDone

  // Notas por pergunta: seguem as mesmas regras de visibilidade (anti-viés) das notas.
  const visibleSelfAnswers = showSelf && selfDone ? (selfAnswers ?? []) : []
  const visibleClientAnswers = showClient && clientDone ? (clientAnswers ?? []) : []
  const hasAnswers = visibleSelfAnswers.length > 0 || visibleClientAnswers.length > 0

  return (
    <div className="col" style={{ gap: 18 }}>
      <div className="grid grid-3">
        <div className="card stat">
          <div className="label"><Icon name="users" size={15} />{t('Self review')} <span className="mono muted">30%</span></div>
          <div className="value">{showSelf ? <ScoreChip value={selfDone ? selfAvg : null} lg /> : <Icon name="lock" size={22} />}</div>
          <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
            {!selfDone ? t('Pendente') : showSelf ? t('Concluída') : t('Oculta até o encerramento')}
          </div>
        </div>
        <div className="card stat">
          <div className="label"><Icon name="building" size={15} />{t('Review cliente')} <span className="mono muted">70%</span></div>
          <div className="value">{showClient ? <ScoreChip value={clientDone ? clientAvg : null} lg /> : <Icon name="lock" size={22} />}</div>
          <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
            {!clientDone ? t('Pendente') : showClient ? t('Concluída') : t('Oculta até o encerramento')}
          </div>
        </div>
        <div className="card stat" style={{ outline: finalScore != null ? '2px solid var(--accent-soft)' : 'none' }}>
          <div className="label"><Icon name="award" size={15} />{t('Score final')}</div>
          <div className="value">
            {(perspective !== 'admin' && !cycleClosed) ? <span className="muted">—</span> : <ScoreChip value={finalScore} lg />}
          </div>
          <div className="muted mono" style={{ fontSize: 11.5, marginTop: 6 }}>{t('self·0.30 + cliente·0.70')}</div>
        </div>
      </div>

      {perspective === 'admin' && finalScore != null && <DecisionBanner score={finalScore} />}
      {blindReason && <div className="callout"><Icon name="lock" />{blindReason}</div>}

      <div className={'l-split s320' + (bothVisible ? '' : ' l-split-single')}>
        <div className="card">
          <div className="card-head"><Icon name="dashboard" size={16} /><h3>{t('Notas por dimensão')}</h3></div>
          <div className="card-pad">
            {DIMENSIONS.map((d) => {
              const sv = showSelf && selfDone && selfDims ? selfDims[d.key] : null
              const cv = showClient && clientDone && clientDims ? clientDims[d.key] : null
              return (
                <div key={d.key} style={{ padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="between" style={{ marginBottom: 7 }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{t(d.label)}</span>
                    <div className="row" style={{ gap: 8 }}>
                      {sv != null && (
                        <span className="badge" title="Self">
                          <span className="lg-dot" style={{ background: 'var(--s2)', width: 7, height: 7 }} />{fmt(sv)}
                        </span>
                      )}
                      {cv != null && (
                        <span className="badge" title="Cliente">
                          <span className="lg-dot" style={{ background: 'var(--accent)', width: 7, height: 7 }} />{fmt(cv)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ position: 'relative', height: 8, borderRadius: 6, background: 'var(--surface-3)' }}>
                    {cv != null && (
                      <div style={{
                        position: 'absolute', inset: 0, width: (cv / 5 * 100) + '%',
                        background: 'var(--accent)', borderRadius: 6, opacity: 0.9,
                      }} />
                    )}
                    {sv != null && (
                      <div style={{
                        position: 'absolute', top: -2, height: 12, width: 2,
                        left: `calc(${sv / 5 * 100}% - 1px)`,
                        background: 'var(--s2)', borderRadius: 2,
                      }} title="Self" />
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        {bothVisible && selfDims && clientDims && (
          <div className="card card-pad">
            <Radar self={selfDims} client={clientDims} />
          </div>
        )}
      </div>

      {hasAnswers && (
        <AnswersCard selfAnswers={visibleSelfAnswers} clientAnswers={visibleClientAnswers} />
      )}

      {(showSelf || showClient) && (
        <div className="grid grid-2">
          {showSelf && selfDone && (
            <OpenCard title={t('Auto-avaliação')} icon="users" open={selfOpen} dotColor="var(--s2)" />
          )}
          {showClient && clientDone && (
            <OpenCard title={`${t('Cliente')}${clientName ? ` · ${clientName}` : ''}`} icon="building" open={clientOpen} dotColor="var(--accent)" />
          )}
        </div>
      )}
    </div>
  )
}

function OpenCard({ title, icon, open, dotColor }: {
  title: string; icon: string; open?: { strengths?: string; growth?: string; extra?: string } | null; dotColor: string
}) {
  const { t } = useLang()
  const has = open && Object.values(open).some((v) => v && v.trim())
  return (
    <div className="card">
      <div className="card-head">
        <span className="lg-dot" style={{ background: dotColor, width: 9, height: 9 }} />
        <h3>{title}</h3>
      </div>
      <div className="card-pad col" style={{ gap: 14 }}>
        {!has && <div className="muted" style={{ fontSize: 13 }}>{t('Sem comentários abertos neste ciclo.')}</div>}
        {OPEN_QUESTIONS.map((o) => open && open[o.key] ? (
          <div key={o.key}>
            <div className="mono" style={{ fontSize: 11, color: 'var(--ink-3)', marginBottom: 3 }}>{t(o.label)}</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>{open[o.key]}</div>
          </div>
        ) : null)}
      </div>
    </div>
  )
}

function AnswersCard({ selfAnswers, clientAnswers }: {
  selfAnswers: QuestionAnswer[]; clientAnswers: QuestionAnswer[]
}) {
  const { t, lang } = useLang()
  const [open, setOpen] = useState(false)
  const total = new Set([...selfAnswers, ...clientAnswers].map((q) => `${q.dimension}-${q.order}`)).size
  const questionText = (q: QuestionAnswer) =>
    (lang === 'en' ? q.textEn : lang === 'es' ? q.textEs : null) ?? t(q.text)

  return (
    <div className="card">
      <div className="card-head">
        <Icon name="form" size={16} />
        <h3>{t('Notas por pergunta')}</h3>
        <span className="muted" style={{ fontSize: 12 }}>{total} {t('perguntas')}</span>
        <div className="row" style={{ gap: 12, marginLeft: 'auto', fontSize: 12 }}>
          {open && selfAnswers.length > 0 && (
            <span className="row muted" style={{ gap: 6 }}>
              <span className="lg-dot" style={{ background: 'var(--s2)', width: 7, height: 7 }} />{t('Auto-avaliação')}
            </span>
          )}
          {open && clientAnswers.length > 0 && (
            <span className="row muted" style={{ gap: 6 }}>
              <span className="lg-dot" style={{ background: 'var(--accent)', width: 7, height: 7 }} />{t('Cliente')}
            </span>
          )}
          <button className="btn btn-sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            {open ? t('Ocultar notas') : t('Ver notas')}
            <Icon name="chevronDown" size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
          </button>
        </div>
      </div>
      {open && (
      <div className="card-pad col" style={{ gap: 18 }}>
        {DIMENSIONS.map((d) => {
          // Auto e cliente respondem as mesmas perguntas; elas são pareadas pela ordem dentro da dimensão.
          const orders = [...new Set(
            [...selfAnswers, ...clientAnswers].filter((q) => q.dimension === d.key).map((q) => q.order)
          )].sort((a, b) => a - b)
          if (orders.length === 0) return null

          return (
            <div key={d.key}>
              <div className="mono" style={{ fontSize: 11, color: 'var(--ink-3)', marginBottom: 2 }}>{t(d.label)}</div>
              {orders.map((order, i) => {
                const sq = selfAnswers.find((q) => q.dimension === d.key && q.order === order)
                const cq = clientAnswers.find((q) => q.dimension === d.key && q.order === order)
                const q = sq ?? cq
                if (!q) return null
                return (
                  <div key={order} className="between" style={{
                    gap: 16, alignItems: 'flex-start', padding: '9px 0',
                    borderBottom: i < orders.length - 1 ? '1px solid var(--border)' : 'none',
                  }}>
                    <span style={{ fontSize: 13.5, lineHeight: 1.5 }}>{questionText(q)}</span>
                    <div className="row" style={{ gap: 8, flexShrink: 0 }}>
                      {sq && (
                        <span className="badge" title={t('Auto-avaliação')}>
                          <span className="lg-dot" style={{ background: 'var(--s2)', width: 7, height: 7 }} />{sq.score}
                        </span>
                      )}
                      {cq && (
                        <span className="badge" title={t('Cliente')}>
                          <span className="lg-dot" style={{ background: 'var(--accent)', width: 7, height: 7 }} />{cq.score}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
      )}
    </div>
  )
}
