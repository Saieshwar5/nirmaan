import type { AgentDefinition } from "@nirmaan/shared";

interface AgentAvatarProps {
  agent: Pick<AgentDefinition, "name" | "accentColor" | "avatarAnimal">;
  size?: number;
}

/**
 * Refined monogram avatar badge with subtle tinted ring matching each agent's accent.
 */
export function AgentAvatar({ agent, size = 28 }: AgentAvatarProps) {
  const initials = agent.name.slice(0, 2).toUpperCase();
  return (
    <span
      title={`${agent.name} (${agent.avatarAnimal})`}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        flexShrink: 0,
        display: "inline-grid",
        placeItems: "center",
        fontSize: Math.round(size * 0.39),
        fontWeight: 600,
        letterSpacing: "-0.02em",
        color: agent.accentColor,
        background: `${agent.accentColor}16`,
        border: `1px solid ${agent.accentColor}38`,
      }}
    >
      {initials}
    </span>
  );
}
