import {
  CalendarClock,
  Compass,
  Hotel,
  Network,
  Wallet,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { AgentId, AgentStateSnapshot } from '../../shared/types';

interface AgentCardArchitectureProps {
  mode: 'architecture';
  stepNumber: string;
  agentId: AgentId;
  title: string;
  subtitle: string;
  description: string;
  index: number;
  showConnector?: boolean;
}

interface AgentCardLiveProps {
  mode: 'live';
  agent: AgentStateSnapshot;
  index: number;
}

type AgentCardProps = AgentCardArchitectureProps | AgentCardLiveProps;

const AGENT_ICONS: Record<AgentId, typeof Compass> = {
  destination: Compass,
  budget: Wallet,
  hotel: Hotel,
  itinerary: CalendarClock,
  coordinator: Network,
};

function getStatusLabel(status: AgentStateSnapshot['status']): string {
  switch (status) {
    case 'completed':
      return 'Verified';
    case 'running':
      return 'Working';
    case 'revising':
      return 'Revising';
    case 'queued':
      return 'Queued';
    case 'error':
      return 'Halted';
    default:
      return 'Standby';
  }
}

export function AgentCard(props: AgentCardProps) {
  const prefersReducedMotion = useReducedMotion();

  if (props.mode === 'architecture') {
    const Icon = AGENT_ICONS[props.agentId];
    return (
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{
          duration: 0.55,
          delay: props.index * 0.08,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="relative flex flex-col justify-between rounded-[20px] border border-[#101C2C]/10 bg-white/85 p-6 backdrop-blur-[18px] shadow-[0_12px_36px_rgba(16,28,44,0.06)] transition-transform duration-300 hover:-translate-y-1 dark:border-white/12 dark:bg-[#101C2C]/90 dark:shadow-[0_16px_42px_rgba(0,0,0,0.3)]"
      >
        {props.showConnector && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 top-1/2 hidden h-px w-4 bg-[#101C2C]/20 dark:bg-white/20 xl:block"
          />
        )}

        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs font-semibold tracking-widest text-[#84919C] tabular-nums dark:text-white/55">
              {props.stepNumber}
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#101C2C] text-[#42D6C3] dark:border dark:border-[#42D6C3]/35 dark:bg-[#0A131F]">
              <Icon className="h-5 w-5" />
            </span>
          </div>

          <h3 className="mt-5 font-display text-lg font-semibold text-[#101C2C] dark:text-white">
            {props.title}
          </h3>
          <p className="mt-1 text-xs font-medium text-[#84919C] dark:text-[#42D6C3]">
            {props.subtitle}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#4E5B66] dark:text-white/75">
            {props.description}
          </p>
        </div>

        <div className="mt-5 h-0.5 w-10 rounded-full bg-[#42D6C3]" />
      </motion.div>
    );
  }

  const { agent, index } = props;
  const Icon = AGENT_ICONS[agent.id];
  const isActive = agent.status === 'running' || agent.status === 'revising';
  const isDone = agent.status === 'completed';

  return (
    <motion.section
      data-testid={`agent-card-${agent.id}`}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.5,
        delay: index * 0.06,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`flex flex-col justify-between rounded-[20px] p-6 backdrop-blur-[18px] transition-all duration-300 ${
        isActive
          ? 'glass-navy border-[#42D6C3]/50 text-white'
          : 'glass-light text-[#101C2C] dark:text-white'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${
                isActive
                  ? 'bg-[#42D6C3] text-[#101C2C]'
                  : 'bg-[#101C2C] text-[#42D6C3] dark:border dark:border-[#42D6C3]/35 dark:bg-[#0A131F]'
              }`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <h3
                className={`font-display text-base font-semibold ${
                  isActive ? 'text-white' : 'text-[#101C2C] dark:text-white'
                }`}
              >
                {agent.name}
              </h3>
              <p
                className={`mt-0.5 text-xs ${
                  isActive
                    ? 'text-white/75'
                    : 'text-[#84919C] dark:text-[#42D6C3]'
                }`}
              >
                {getStatusLabel(agent.status)}
                {agent.revisionCount > 0 ? ` · ${agent.revisionCount} rev` : ''}
              </p>
            </div>
          </div>

          <span
            className={`font-mono text-xs font-semibold tabular-nums ${
              isActive
                ? 'text-[#42D6C3]'
                : isDone
                  ? 'text-[#101C2C] dark:text-[#42D6C3]'
                  : 'text-[#84919C] dark:text-white/60'
            }`}
          >
            {agent.progress}%
          </span>
        </div>

        {/* Teal Progress Indicator */}
        <div
          className={`mt-4 h-1.5 w-full overflow-hidden rounded-full ${
            isActive ? 'bg-white/15' : 'bg-[#101C2C]/10 dark:bg-white/15'
          }`}
        >
          <div
            className="h-full rounded-full bg-[#42D6C3] transition-all duration-500"
            style={{ width: `${agent.progress}%` }}
          />
        </div>

        {/* Findings */}
        <div className="mt-4">
          {agent.findings.length === 0 ? (
            <p
              className={`text-xs leading-relaxed ${
                isActive ? 'text-white/70' : 'text-[#4E5B66] dark:text-white/70'
              }`}
            >
              {agent.responsibility}
            </p>
          ) : (
            <ul
              className={`space-y-1.5 text-xs leading-relaxed ${
                isActive ? 'text-white/90' : 'text-[#4E5B66] dark:text-white/80'
              }`}
            >
              {agent.findings.slice(0, 3).map((finding, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#42D6C3]"
                  />
                  <span>{finding}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </motion.section>
  );
}
