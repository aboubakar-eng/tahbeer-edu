import sys

filepath = 'src/components/BatchPerformanceReportModal.tsx'
with open(filepath, 'r') as f:
    lines = f.readlines()

# Line 235 (index 234) is '    }\n'
# Line 255 (index 254) is '    }\n'
# Let's verify line 236 (index 235) has '        try {\n'
assert 'try {' in lines[235]
assert 'revText = currentReviewBlock' in lines[250]

replacement_lines = [
    '    if (!resolvedRevPassage && plan) {\n',
    '      try {\n',
    '        const cumStatus = resolveCumulativeReviewStatus(plan);\n',
    "        const track = plan.reviewTrack || 'half_juz';\n",
    '        const dir = cumStatus.direction;\n',
    '        const allBlocks = getQuranBlocksByTrack(track, dir);\n',
    '        const masteredSet = new Set<string>([\n',
    '          ...(plan.masteredReviewBlocks || []),\n',
    '          ...cumStatus.masteredReviewBlocks,\n',
    '        ]);\n',
    '        const availableBlocks = allBlocks.filter((b) => masteredSet.has(b.id));\n',
    '        const validBlockId =\n',
    '          plan.currentReviewBlockId && availableBlocks.some((b) => b.id === plan.currentReviewBlockId)\n',
    '            ? plan.currentReviewBlockId\n',
    "            : availableBlocks[0]?.id || plan.currentReviewBlockId || '';\n",
    '        const currentReviewBlock = availableBlocks.find((b) => b.id === validBlockId) || availableBlocks[0] || (validBlockId ? getBlockById(validBlockId) : undefined);\n',
    '        if (currentReviewBlock) {\n',
    '          resolvedRevPassage = `${currentReviewBlock.name} (ص ${currentReviewBlock.startPage} - ${currentReviewBlock.endPage})`;\n',
    '        } else if (validBlockId) {\n',
    '          const blk = getBlockById(validBlockId);\n',
    '          if (blk) resolvedRevPassage = `${blk.name} (ص ${blk.startPage} - ${blk.endPage})`;\n',
    '        }\n',
    '      } catch {\n',
    '        // fallback\n',
    '      }\n',
    '    }\n'
]

new_lines = lines[:235] + replacement_lines + lines[255:]
with open(filepath, 'w') as f:
    f.writelines(new_lines)

print("Successfully replaced lines 236-255")
