export interface ReinigerEffects {
  // Phase 1: Tricktisch Rendering Engine
  atmosphericDepth: {
    enabled: boolean;
    opacityMultiplier: number; // Maps Z-depth to opacity
    blurMultiplier: number; // Maps Z-depth to blur
  };
  scissorCutEdges: {
    enabled: boolean;
    jitterAmount: number; // Edge fiber jitter intensity
    seed: number; // Random seed for consistent jitter
  };
  backlitHalation: {
    enabled: boolean;
    glowIntensity: number; // Rim light intensity
    glowColor: string; // Halation color
    glowSize: number; // Glow spread
  };
  
  // Phase 2: Lead & Wire Physics
  leadJointInertia: {
    enabled: boolean;
    gravity: number; // Gravity strength
    momentum: number; // Momentum preservation
    settleTime: number; // Time to settle
  };
  threadJointMotion: {
    enabled: boolean;
    springStrength: number; // Spring physics strength
    damping: number; // Motion damping
    delay: number; // Follow delay in ms
  };
  stopMotionStep: {
    enabled: boolean;
    targetFPS: number; // 12, 8, etc.
    smoothingFrames: number; // Background smoothing
  };
  
  // Phase 3: Profile-First Locomotion
  silhouetteOptimizer: {
    enabled: boolean;
    minSeparation: number; // Minimum pixel separation
    cheatAmount: number; // How much to "cheat" limbs outward
  };
  jointCollisionAvoidance: {
    enabled: boolean;
    edgeHighlight: boolean; // Add edge highlights for overlapping
    highlightColor: string;
    highlightIntensity: number;
  };
  
  // Phase 4: Cutter Interface
  digitalScissorTool: {
    enabled: boolean;
    maxAnchorPoints: number; // Limit smooth curves
    forcedImperfection: number; // Add intentional irregularity
  };
  leadWeightMapping: {
    enabled: boolean;
    weightMap: Map<string, 'lead' | 'paper'>; // Part weight mapping
    swingMultiplier: number; // How much weight affects swing
  };
}

export const defaultReinigerEffects: ReinigerEffects = {
  atmosphericDepth: {
    enabled: false,
    opacityMultiplier: 0.15, // Each depth layer reduces opacity by 15%
    blurMultiplier: 0.5, // Each depth layer adds 0.5px blur
  },
  scissorCutEdges: {
    enabled: false,
    jitterAmount: 1.5,
    seed: 12345,
  },
  backlitHalation: {
    enabled: false,
    glowIntensity: 0.3,
    glowColor: '#ffeb3b',
    glowSize: 3,
  },
  leadJointInertia: {
    enabled: false,
    gravity: 9.8,
    momentum: 0.8,
    settleTime: 500,
  },
  threadJointMotion: {
    enabled: false,
    springStrength: 0.6,
    damping: 0.85,
    delay: 100,
  },
  stopMotionStep: {
    enabled: false,
    targetFPS: 12,
    smoothingFrames: 3,
  },
  silhouetteOptimizer: {
    enabled: false,
    minSeparation: 5,
    cheatAmount: 8,
  },
  jointCollisionAvoidance: {
    enabled: false,
    edgeHighlight: true,
    highlightColor: '#ffffff',
    highlightIntensity: 0.4,
  },
  digitalScissorTool: {
    enabled: false,
    maxAnchorPoints: 8,
    forcedImperfection: 2,
  },
  leadWeightMapping: {
    enabled: false,
    weightMap: new Map(),
    swingMultiplier: 1.5,
  },
};

// Master Reiniger Preset
export const masterReinigerPreset: ReinigerEffects = {
  atmosphericDepth: {
    enabled: true,
    opacityMultiplier: 0.15,
    blurMultiplier: 0.5,
  },
  scissorCutEdges: {
    enabled: true,
    jitterAmount: 1.5,
    seed: 12345,
  },
  backlitHalation: {
    enabled: true,
    glowIntensity: 0.3,
    glowColor: '#ffeb3b',
    glowSize: 3,
  },
  leadJointInertia: {
    enabled: true,
    gravity: 9.8,
    momentum: 0.8,
    settleTime: 500,
  },
  threadJointMotion: {
    enabled: true,
    springStrength: 0.6,
    damping: 0.85,
    delay: 100,
  },
  stopMotionStep: {
    enabled: true,
    targetFPS: 12,
    smoothingFrames: 3,
  },
  silhouetteOptimizer: {
    enabled: true,
    minSeparation: 5,
    cheatAmount: 8,
  },
  jointCollisionAvoidance: {
    enabled: true,
    edgeHighlight: true,
    highlightColor: '#ffffff',
    highlightIntensity: 0.4,
  },
  digitalScissorTool: {
    enabled: true,
    maxAnchorPoints: 8,
    forcedImperfection: 2,
  },
  leadWeightMapping: {
    enabled: true,
    weightMap: new Map(),
    swingMultiplier: 1.5,
  },
};
