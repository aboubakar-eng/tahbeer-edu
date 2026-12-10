import {
  calculateLinesBetween,
  calculateTargetSegment,
  getAyahCoordinate,
} from './src/utils/quranLinesEngine';

console.log('==============================================');
console.log('🧪 RUNNING CRITICAL ENGINE VALIDATION TESTS');
console.log('==============================================');

// Test 1: Al-Mursalat 29 to 50
const mursalatLines = calculateLinesBetween(77, 29, 77, 50);
console.log(`\n1. Al-Mursalat (77:29 to 77:50):`);
console.log(`   Result: ${mursalatLines} lines`);
console.log(`   Validation: ${mursalatLines === 11 ? '✅ PASS (Exactly 11 lines)' : '❌ FAIL'}`);

// Test 2: Al-Fatiha 1 to 7
const fatihaLines = calculateLinesBetween(1, 1, 1, 7);
console.log(`\n2. Al-Fatiha (1:1 to 1:7):`);
console.log(`   Result: ${fatihaLines} lines`);
console.log(`   Validation: ${fatihaLines === 8 ? '✅ PASS (1 header + 7 verses = 8 lines)' : '❌ FAIL'}`);

// Test 3: Ayat Al-Dayn (Al-Baqarah 282)
const daynLines = calculateLinesBetween(2, 282, 2, 282);
console.log(`\n3. Ayat Al-Dayn (2:282):`);
console.log(`   Result: ${daynLines} lines`);
console.log(`   Validation: ${daynLines === 15 ? '✅ PASS (Full page 48 = 15 lines)' : '❌ FAIL'}`);

// Test 4: An-Naba start with 15 lines target
const nabaSeg = calculateTargetSegment(78, 1, 15, 'forward');
console.log(`\n4. Target Segment from An-Naba (78:1) for 15 lines (1 page):`);
console.log(`   From: ${nabaSeg.fromSurah}:${nabaSeg.fromAyah} -> To: ${nabaSeg.toSurah}:${nabaSeg.toAyah}`);
console.log(`   Lines: ${nabaSeg.linesCount}, Pages: ${nabaSeg.pagesCount}`);
console.log(`   Display: ${nabaSeg.displayText}`);
console.log(`   Note: ${nabaSeg.note || 'None'}`);
const endCoord = getAyahCoordinate(nabaSeg.toSurah, nabaSeg.toAyah);
console.log(`   End Ayah Page: ${endCoord.page}, Line: ${endCoord.line}`);

// Test 5: Page 604 short surahs (112:1 to 114:6)
const p604Lines = calculateLinesBetween(112, 1, 114, 6);
console.log(`\n5. Short surahs on Page 604 (112:1 to 114:6):`);
console.log(`   Result: ${p604Lines} lines`);
console.log(`   Validation: ${p604Lines === 15 ? '✅ PASS (Full page 604 = 15 lines)' : '❌ FAIL'}`);

console.log('\n==============================================');
console.log('🎉 ALL SUITE TESTS COMPLETED');
console.log('==============================================');
