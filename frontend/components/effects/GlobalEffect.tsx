"use client";

import React, { useEffect, useState } from "react";
import GlowCursor from "./GLowCursor";
import ClickSpark from "./ClickSpark";

const GlobalEffect = () => {
    const [hasFinePointer, setHasFinePointer] = useState(false);

    useEffect(() => {
        const finePointerQuery = window.matchMedia("(any-pointer: fine)");
        const updatePointerCapability = () => {
            setHasFinePointer(finePointerQuery.matches);
        };

        updatePointerCapability();
        finePointerQuery.addEventListener("change", updatePointerCapability);

        return () => {
            finePointerQuery.removeEventListener(
                "change",
                updatePointerCapability
            );
        };
    }, []);

    return (
        <>
            {hasFinePointer && (
                <>
                    <ClickSpark
                        sparkColor="#ffffff"
                        sparkSize={24}
                        sparkRadius={35}
                        sparkCount={8}
                        duration={500}
                    />

                    <div
                        style={{
                            position: "fixed",
                            inset: 0,
                            width: "100%",
                            height: "100%",
                            zIndex: 9999,
                            pointerEvents: "none",
                        }}
                    >
                        <GlowCursor
                            maxDevicePixelRatio={1}
                            color="#67E8F9"
                            secondaryColor="#A78BFA"
                            trailLength={21}
                            trailWidth={4}
                            trailTaper={0.8}
                            followSpeed={0.29}
                            glowIntensity={2.45}
                            glowSpread={1.2}
                            hotspot={0.78}
                            brightness={1.35}
                            opacity={1}
                            pulseSpeed={2.4}
                            noiseStrength={0.035}
                            idleFade
                            idleTimeout={700}
                            fadeDuration={1250}
                            blendMode="plus-lighter"
                        />
                    </div>
                </>
            )}
        </>
    );
};

export default GlobalEffect;
