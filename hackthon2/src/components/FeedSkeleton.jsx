import React from 'react';

const SkeletonCard = () => {
    return (
        <div className="bg-[#0F1623] border border-[#1E2A3D] rounded-2xl p-4 sm:p-6 mb-4 animate-pulse">
            {/* Header */}
            <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-[#161E2E] rounded-full"></div>
                <div className="flex-1">
                    <div className="w-24 h-4 bg-[#161E2E] rounded mb-2"></div>
                    <div className="w-16 h-3 bg-[#161E2E] rounded"></div>
                </div>
                <div className="w-20 h-6 bg-[#161E2E] rounded-full"></div>
            </div>

            {/* Content */}
            <div className="space-y-3 mb-4">
                <div className="w-full h-4 bg-[#161E2E] rounded"></div>
                <div className="w-5/6 h-4 bg-[#161E2E] rounded"></div>
                <div className="w-2/3 h-4 bg-[#161E2E] rounded"></div>
            </div>

            {/* Media Placeholder */}
            <div className="w-full h-48 bg-[#161E2E] rounded-xl mb-4"></div>

            {/* Tags */}
            <div className="flex space-x-2 mb-6">
                <div className="w-12 h-5 bg-[#161E2E] rounded"></div>
                <div className="w-14 h-5 bg-[#161E2E] rounded"></div>
            </div>

            {/* Stats */}
            <div className="flex space-x-6 mb-6">
                <div className="w-10 h-4 bg-[#161E2E] rounded"></div>
                <div className="w-10 h-4 bg-[#161E2E] rounded"></div>
                <div className="w-10 h-4 bg-[#161E2E] rounded"></div>
            </div>

            {/* Score Bar */}
            <div className="border-t border-[#1E2A3D] pt-4 mt-2">
                <div className="flex justify-between items-center mb-2">
                    <div className="w-20 h-4 bg-[#161E2E] rounded"></div>
                    <div className="w-8 h-4 bg-[#161E2E] rounded"></div>
                </div>
                <div className="w-full h-2 bg-[#161E2E] rounded-full"></div>
            </div>
        </div>
    );
};

export default function FeedSkeleton() {
    return (
        <div className="max-w-2xl mx-auto w-full">
            {[...Array(6)].map((_, i) => (
                <SkeletonCard key={i} />
            ))}
        </div>
    );
}