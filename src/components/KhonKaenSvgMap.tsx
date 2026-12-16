"use client";

import React, { useState } from "react";
import KHONKAEN_DISTRICTS from "@/data/khonkaen-districts.json";

export interface DistrictCount {
  id: string;
  slug: string;
  nameTh: string;
  count: number;
}

interface KhonKaenSvgMapProps {
  districts: DistrictCount[];
  selectedDistrictSlug: string;
  onSelectDistrict: (slug: string) => void;
}

interface GeoDistrict {
  code: string;
  slug: string;
  nameTh: string;
  nameEn: string;
  lat: number;
  lng: number;
  cx: number;
  cy: number;
  fill: string;
  sideFill: string;
  path: string;
}

const GEO_DISTRICTS = KHONKAEN_DISTRICTS as GeoDistrict[];

export function KhonKaenSvgMap({
  districts,
  selectedDistrictSlug,
  onSelectDistrict,
}: KhonKaenSvgMapProps) {
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const countMap = new Map(districts.map((d) => [d.slug, d.count]));

  return (
    <div className="relative overflow-hidden py-2 min-h-[440px] flex items-center justify-center select-none">
      {/* 3D Perspective Container */}
      <div
        className="w-full flex items-center justify-center transition-transform duration-500"
        style={{ perspective: "1200px" }}
      >
        <svg
          viewBox="60 25 680 560"
          className="w-full max-w-[680px] h-auto transition-transform duration-500"
          style={{
            transform: "rotateX(20deg) rotateZ(-2deg)",
            transformStyle: "preserve-3d",
          }}
        >
          <defs>
            <pattern id="kk-mudmee" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M10 2 L18 10 L10 18 L2 10 Z"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="0.7"
                opacity="0.22"
              />
            </pattern>
          </defs>

          {/* 3D Extruded Depth Layers (Real Khon Kaen 26-District Silhouette) */}
          <g>
            {[18, 15, 12, 9, 6, 3].map((dy, layerIdx) => (
              <g key={dy} transform={`translate(0, ${dy})`}>
                {GEO_DISTRICTS.map((d) => (
                  <path
                    key={`extrude-${dy}-${d.slug}`}
                    d={d.path}
                    fill={layerIdx < 2 ? "#042F2E" : d.sideFill}
                    stroke={layerIdx < 2 ? "#042F2E" : d.sideFill}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                ))}
              </g>
            ))}
          </g>

          {/* Top Interactive 26 District Polygons */}
          {GEO_DISTRICTS.map((d, idx) => {
            const isSelected = selectedDistrictSlug === d.slug;
            const isHovered = hoveredSlug === d.slug;
            const isMueang = d.slug === "mueang-khon-kaen";
            const liftY = isSelected ? -12 : isHovered ? -6 : 0;

            return (
              <g
                key={d.slug}
                onClick={() => onSelectDistrict(isSelected ? "" : d.slug)}
                onMouseEnter={() => setHoveredSlug(d.slug)}
                onMouseLeave={() => setHoveredSlug(null)}
                className="cursor-pointer transition-transform duration-200"
                style={{ transform: `translateY(${liftY}px)` }}
              >
                {/* Pop-up 3D side skirt for hovered/selected district */}
                {(isSelected || isHovered) && (
                  <g transform="translate(0, 10)">
                    <path
                      d={d.path}
                      fill={isSelected ? "#0F172A" : d.sideFill}
                      strokeLinejoin="round"
                    />
                  </g>
                )}

                <path
                  d={d.path}
                  fill={isSelected ? "#0F172A" : isHovered ? "#115E59" : d.fill}
                  stroke="#FFFFFF"
                  strokeWidth={isSelected ? "2.6" : "1.8"}
                  strokeLinejoin="round"
                  className="transition-colors duration-150"
                />

                {idx % 3 === 0 && !isSelected && !isMueang && (
                  <path d={d.path} fill="url(#kk-mudmee)" className="pointer-events-none" />
                )}
              </g>
            );
          })}

          {/* Overlay Layer: All 26 District Labels + Event Count Badges (always crisp on top) */}
          {GEO_DISTRICTS.map((d) => {
            const count = countMap.get(d.slug) ?? 0;
            const isSelected = selectedDistrictSlug === d.slug;
            const isHovered = hoveredSlug === d.slug;
            const isMueang = d.slug === "mueang-khon-kaen";
            const liftY = isSelected ? -12 : isHovered ? -6 : 0;

            return (
              <g
                key={`label-${d.slug}`}
                transform={`translate(${d.cx}, ${d.cy + liftY})`}
                className="pointer-events-none select-none transition-transform duration-200"
              >
                {count > 0 && (
                  <g transform="translate(0, -14)">
                    <circle cy="2" r="12" fill="#92400E" opacity="0.4" />
                    <circle
                      r="12"
                      fill={isSelected ? "#0F172A" : "#FACC15"}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      textAnchor="middle"
                      dy="4"
                      fontSize="11"
                      fontWeight="800"
                      fill={isSelected ? "#FACC15" : "#0F172A"}
                    >
                      {count}
                    </text>
                  </g>
                )}

                <text
                  y={count > 0 ? 6 : 3}
                  textAnchor="middle"
                  fontSize={isMueang || isSelected || isHovered ? "11.5" : "9.5"}
                  fontWeight="700"
                  fill={isSelected || isHovered || isMueang ? "#FFFFFF" : "#0F172A"}
                  stroke={isSelected || isHovered || isMueang ? "#0F172A" : "#FFFFFF"}
                  strokeWidth="2.8"
                  paintOrder="stroke"
                >
                  {d.nameTh}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
