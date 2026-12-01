import { useState } from 'react'
import {
  ShieldCheck,
  Plus,
  Trash2,
  Clock,
  BarChart2,
  RefreshCw,
  Percent,
  ListChecks,
} from 'lucide-react'
import {
  useRules,
  useCreateRule,
  useToggleRule,
  useDeleteRule,
} from '../hooks/useRules'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'
import { CardSkeleton } from '../components/ui/Skeleton'
import type { Rule, RuleType } from '../types'

type PredefinedRuleType = Exclude<RuleType, 'custom'>

const RULE_META: Record<
  PredefinedRuleType,
  {
    label: string
    icon: typeof ShieldCheck
    desc: string
    placeholder: string
    inputType: string
  }
> = {
  max_capital_percent: {
    label: 'Max capital per trade',
    icon: Percent,
    desc: 'Warn when one trade uses more than this % of your account capital',
    placeholder: 'e.g. 5',
    inputType: 'number',
  },
  max_trades_per_day: {
    label: 'Max trades per day',
    icon: BarChart2,
    desc: 'Warn when you log more trades than this in a day',
    placeholder: 'e.g. 3',
    inputType: 'number',
  },
  no_trade_after_time: {
    label: 'Trading cutoff time',
    icon: Clock,
    desc: 'Warn when a trade is entered after this time',
    placeholder: '15:30',
    inputType: 'time',
  },
  no_revenge_trade: {
    label: 'No revenge trades',
    icon: RefreshCw,
    desc: 'Warn when you trade within 30 minutes of a loss',
    placeholder: '',
    inputType: 'toggle',
  },
}

const PREDEFINED_TYPES = Object.keys(
  RULE_META
) as PredefinedRuleType[]

function RuleCard({ rule }: { rule: Rule }) {
  const toggle = useToggleRule()
  const del = useDeleteRule()

  const isCustom = rule.type === 'custom'

  const meta = isCustom
    ? {
        label: rule.name || 'Custom rule',
        icon: ListChecks,
        desc: rule.description || 'Personal trading rule',
        inputType: 'toggle',
      }
    : RULE_META[rule.type as PredefinedRuleType]

  const Icon = meta.icon

  return (
    <div
      className="card p-4 sm:p-5 flex items-center gap-4"
      style={{
        opacity: rule.isActive ? 1 : 0.7,
      }}
    >
      {/* Rule icon */}
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
        style={{
          background: rule.isActive
            ? 'var(--brand-bg)'
            : 'var(--bg2)',
        }}
      >
        <Icon
          size={19}
          style={{
            color: rule.isActive
              ? 'var(--brand)'
              : 'var(--text3)',
          }}
        />
      </div>

      {/* Rule information */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p
            className="text-[15px] font-semibold break-words"
            style={{ color: 'var(--text)' }}
          >
            {meta.label}
          </p>

          {isCustom && (
            <span
              className="text-[10px] font-medium px-1.5 py-0.5 rounded-md"
              style={{
                background: 'var(--bg2)',
                color: 'var(--text3)',
                border: '1px solid var(--border)',
              }}
            >
              Custom
            </span>
          )}

          {!isCustom && meta.inputType !== 'toggle' && (
            <span
              className="mono text-[13px] font-medium px-1.5 py-0.5 rounded-md"
              style={{
                background: 'var(--bg2)',
                color: 'var(--text)',
              }}
            >
              {String(rule.value)}
              {rule.type === 'max_capital_percent'
                ? '%'
                : ''}
            </span>
          )}
        </div>

        <p
          className="text-[13px] mt-0.5 leading-relaxed break-words"
          style={{ color: 'var(--text3)' }}
        >
          {meta.desc}
        </p>
      </div>

      {/* Rule actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          role="switch"
          aria-checked={rule.isActive}
          aria-label={meta.label}
          disabled={toggle.isPending || del.isPending}
          onClick={() => toggle.mutate(rule._id)}
          className="w-11 h-6 rounded-full relative transition-colors disabled:opacity-50"
          style={{
            background: rule.isActive
              ? 'var(--brand)'
              : 'var(--border2)',
          }}
        >
          <span
            className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full shadow-sm transition-transform duration-200"
            style={{
              background: '#fff',
              transform: rule.isActive
                ? 'translateX(20px)'
                : 'translateX(0)',
            }}
          />
        </button>

        <button
          type="button"
          onClick={() => del.mutate(rule._id)}
          disabled={del.isPending || toggle.isPending}
          aria-label={`Delete ${meta.label}`}
          title="Delete rule"
          className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-[var(--loss-bg)] disabled:opacity-50"
          style={{ color: 'var(--loss)' }}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  )
}

export default function Rules() {
  const { data: rules, isLoading } = useRules()
  const { mutate: create, isPending } = useCreateRule()

  const [open, setOpen] = useState(false)

  const [type, setType] = useState<RuleType>(
    'max_capital_percent'
  )

  const [value, setValue] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  // Only predefined rules are restricted to one per type.
  const existingTypes = new Set(
    (rules ?? [])
      .filter((rule) => rule.type !== 'custom')
      .map((rule) => rule.type)
  )

  const available = PREDEFINED_TYPES.filter(
    (key) => !existingTypes.has(key)
  )

  const isCustom = type === 'custom'

  const selectedMeta = isCustom
    ? null
    : RULE_META[type]

  const needsValue =
    selectedMeta !== null &&
    selectedMeta.inputType !== 'toggle'

  const resetForm = () => {
    setValue('')
    setName('')
    setDescription('')
  }

  const openModal = () => {
    setType(available[0] ?? 'custom')
    resetForm()
    setOpen(true)
  }

  const closeModal = () => {
    if (isPending) return

    setOpen(false)
    resetForm()
  }

  const handleTypeChange = (nextType: RuleType) => {
    setType(nextType)
    resetForm()
  }

  const numericValue = Number(value)

  const invalidValue =
    needsValue &&
    (
      !value.trim() ||
      (
        selectedMeta?.inputType === 'number' &&
        (
          !Number.isFinite(numericValue) ||
          numericValue <= 0 ||
          (
            type === 'max_capital_percent' &&
            numericValue > 100
          ) ||
          (
            type === 'max_trades_per_day' &&
            !Number.isInteger(numericValue)
          )
        )
      )
    )

  const cannotCreate =
    isPending ||
    (
      isCustom
        ? !name.trim()
        : existingTypes.has(type) || invalidValue
    )

  const handleCreate = () => {
    if (cannotCreate) return

    const onSuccess = () => {
      setOpen(false)
      resetForm()
    }

    // Custom rule
    if (isCustom) {
      create(
        {
          type: 'custom',
          value: true,
          name: name.trim(),
          description: description.trim(),
        },
        { onSuccess }
      )

      return
    }

    // Predefined rule
    const v =
      type === 'no_revenge_trade'
        ? true
        : selectedMeta?.inputType === 'number'
          ? Number(value)
          : value

    create(
      {
        type,
        value: v,
      },
      { onSuccess }
    )
  }

  return (
    <div className="space-y-4 max-w-3xl">
      {/* Page introduction */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <p
          className="text-[14px] max-w-[520px] leading-relaxed"
          style={{ color: 'var(--text2)' }}
        >
          Predefined rules are checked each time you log a
          trade. Custom rules are personal discipline
          reminders. Neither blocks you from logging trades.
        </p>

        <button
          type="button"
          onClick={openModal}
          disabled={isLoading}
          className="btn-primary text-[13.5px] !py-2.5"
        >
          <Plus size={15} />
          Add rule
        </button>
      </div>

      {/* Rules list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : !rules?.length ? (
        <EmptyState
          icon={ShieldCheck}
          title="No rules yet"
          description="Set trading limits or create your own personal rules to stay disciplined and consistent."
          action={
            <button
              type="button"
              className="btn-primary"
              onClick={openModal}
            >
              <Plus size={16} />
              Add your first rule
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => (
            <RuleCard key={rule._id} rule={rule} />
          ))}
        </div>
      )}

      {/* Add rule modal */}
      <Modal
        open={open}
        onClose={closeModal}
        title="Add a trading rule"
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            handleCreate()
          }}
        >
          {/* Rule type */}
          <div>
            <label
              className="label"
              htmlFor="rule-type"
            >
              Rule
            </label>

            <select
              id="rule-type"
              className="input-base"
              value={type}
              onChange={(e) =>
                handleTypeChange(
                  e.target.value as RuleType
                )
              }
            >
              {PREDEFINED_TYPES.map((key) => (
                <option
                  key={key}
                  value={key}
                  disabled={existingTypes.has(key)}
                >
                  {RULE_META[key].label}
                  {existingTypes.has(key)
                    ? ' (already set)'
                    : ''}
                </option>
              ))}

              <option value="custom">
                Custom rule
              </option>
            </select>
          </div>

          {isCustom ? (
            <>
              {/* Custom rule information */}
              <div className="card2 p-3.5 flex items-start gap-3">
                <ListChecks
                  size={18}
                  className="shrink-0 mt-0.5"
                  style={{ color: 'var(--brand)' }}
                />

                <p
                  className="text-[13px] leading-relaxed"
                  style={{ color: 'var(--text2)' }}
                >
                  Create a personal trading rule based on
                  your strategy, discipline, or risk
                  management preferences.
                </p>
              </div>

              {/* Custom rule name */}
              <div>
                <label
                  className="label"
                  htmlFor="rule-name"
                >
                  Rule name
                </label>

                <input
                  id="rule-name"
                  className="input-base"
                  type="text"
                  placeholder="e.g. Always use a stop loss"
                  value={name}
                  maxLength={80}
                  required
                  onChange={(e) =>
                    setName(e.target.value)
                  }
                />
              </div>

              {/* Custom rule description */}
              <div>
                <label
                  className="label"
                  htmlFor="rule-description"
                >
                  Description{' '}
                  <span
                    className="font-normal"
                    style={{ color: 'var(--text3)' }}
                  >
                    (optional)
                  </span>
                </label>

                <textarea
                  id="rule-description"
                  className="input-base resize-none"
                  rows={3}
                  maxLength={300}
                  placeholder="Describe the rule you want to follow..."
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                />

                <p
                  className="text-[11px] text-right mt-1"
                  style={{ color: 'var(--text3)' }}
                >
                  {description.length}/300
                </p>
              </div>
            </>
          ) : (
            <>
              {/* Predefined rule information */}
              <div className="card2 p-3.5">
                <p
                  className="text-[13px] leading-relaxed"
                  style={{ color: 'var(--text2)' }}
                >
                  {selectedMeta?.desc}.
                </p>
              </div>

              {needsValue && (
                <div>
                  <label
                    className="label"
                    htmlFor="rule-value"
                  >
                    Limit
                  </label>

                  <input
                    id="rule-value"
                    className="input-base"
                    type={selectedMeta?.inputType}
                    placeholder={
                      selectedMeta?.placeholder
                    }
                    value={value}
                    required
                    min={
                      type === 'max_capital_percent'
                        ? 0.01
                        : type === 'max_trades_per_day'
                          ? 1
                          : undefined
                    }
                    max={
                      type === 'max_capital_percent'
                        ? 100
                        : undefined
                    }
                    step={
                      type === 'max_capital_percent'
                        ? 'any'
                        : type === 'max_trades_per_day'
                          ? 1
                          : undefined
                    }
                    onChange={(e) =>
                      setValue(e.target.value)
                    }
                  />
                </div>
              )}
            </>
          )}

          {/* Modal actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              className="btn-ghost flex-1"
              onClick={closeModal}
              disabled={isPending}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn-primary flex-1"
              disabled={cannotCreate}
            >
              {isPending ? 'Adding…' : 'Add rule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}