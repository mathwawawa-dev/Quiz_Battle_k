import * as XLSX from 'xlsx'
import { nanoid } from 'nanoid'
import type { NewQuestion, Question, Choice, QuestionType } from '../types'

// ─── 문제 유형 매핑 ──────────────────────────────────────────────────────────

const TYPE_MAP: Record<string, QuestionType> = {
  '객관식': 'multiple_choice',
  '다지선다': 'multi_select',
  '주관식': 'short_answer',
  'OX': 'ox',
  'ox': 'ox',
  'O/X': 'ox',
  '순서배열': 'ordering',
}

// ─── 파싱 결과 타입 ──────────────────────────────────────────────────────────

export interface ImportRow {
  rowNum: number        // 엑셀 행 번호 (헤더 제외, 2부터 시작)
  question: NewQuestion
  error?: string        // 에러 있으면 스킵 대상
}

// ─── 엑셀 파일 파싱 ──────────────────────────────────────────────────────────

export function parseExcel(file: File): Promise<ImportRow[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, {
          defval: '',
          raw: false,   // 모든 값을 문자열로
        })
        // 빈 행 제거 후 파싱
        const results: ImportRow[] = rows
          .filter(row => String(row['문제내용'] || '').trim())
          .map((row, idx) => parseRow(row, idx + 2))
        resolve(results)
      } catch (err) {
        reject(new Error('파일을 읽는 중 오류가 발생했습니다. 올바른 엑셀 파일인지 확인하세요.'))
      }
    }
    reader.onerror = () => reject(new Error('파일 읽기 실패'))
    reader.readAsArrayBuffer(file)
  })
}

// ─── 행 단위 파싱 ────────────────────────────────────────────────────────────

function parseRow(row: Record<string, string>, rowNum: number): ImportRow {
  const typeKor  = String(row['문제유형'] || '').trim()
  const content  = String(row['문제내용'] || '').trim()
  const imageUrl = String(row['이미지URL'] || '').trim() || undefined
  const answer   = String(row['정답'] || '').trim()
  const timeLimit = Math.max(5, Math.min(300, parseInt(String(row['제한시간(초)'] || '30')) || 30))
  const points    = Math.max(10, parseInt(String(row['배점'] || '100')) || 100)

  const type = TYPE_MAP[typeKor]

  if (!type) {
    return {
      rowNum,
      question: { type: 'multiple_choice', content, imageUrl, choices: [], timeLimit, points },
      error: `알 수 없는 문제유형: "${typeKor}". (객관식 / 다지선다 / 주관식 / OX / 순서배열)`,
    }
  }
  if (!content) {
    return {
      rowNum,
      question: { type, content, imageUrl, choices: [], timeLimit, points },
      error: '문제내용이 비어있습니다.',
    }
  }

  // 선택지 1~6 읽기 (빈 칸 제외)
  const choiceTexts = [1,2,3,4,5,6]
    .map(i => String(row[`선택지${i}`] || '').trim())

  let choices: Choice[] = []
  let correctAnswer: string | undefined
  let error: string | undefined

  switch (type) {
    case 'short_answer': {
      correctAnswer = answer
      if (!correctAnswer) error = '주관식 정답이 비어있습니다.'
      break
    }
    case 'ox': {
      const correct = answer.toUpperCase()
      if (correct !== 'O' && correct !== 'X') {
        error = `OX 정답은 O 또는 X이어야 합니다. (입력값: "${answer}")`
      }
      choices = [
        { id: 'O', text: 'O', isCorrect: correct === 'O' },
        { id: 'X', text: 'X', isCorrect: correct === 'X' },
      ]
      break
    }
    case 'multiple_choice': {
      const filledChoices = choiceTexts.filter(Boolean)
      if (filledChoices.length < 2) { error = '객관식은 선택지가 최소 2개 필요합니다.'; break }
      const correctIdx = parseInt(answer) - 1
      if (isNaN(correctIdx) || correctIdx < 0 || correctIdx >= filledChoices.length) {
        error = `정답 번호가 잘못되었습니다. (입력값: "${answer}", 선택지 수: ${filledChoices.length})`
        break
      }
      choices = filledChoices.map((text, i) => ({
        id: nanoid(6), text, isCorrect: i === correctIdx,
      }))
      break
    }
    case 'multi_select': {
      const filledChoices = choiceTexts.filter(Boolean)
      if (filledChoices.length < 2) { error = '다지선다는 선택지가 최소 2개 필요합니다.'; break }
      const correctIndices = answer.split(',').map(s => parseInt(s.trim()) - 1)
      if (correctIndices.some(i => isNaN(i) || i < 0 || i >= filledChoices.length)) {
        error = `정답 번호가 잘못되었습니다. (입력값: "${answer}")`
        break
      }
      choices = filledChoices.map((text, i) => ({
        id: nanoid(6), text, isCorrect: correctIndices.includes(i),
      }))
      break
    }
    case 'ordering': {
      const filledChoices = choiceTexts.filter(Boolean)
      if (filledChoices.length < 2) { error = '순서배열은 항목이 최소 2개 필요합니다.'; break }
      choices = filledChoices.map(text => ({ id: nanoid(6), text, isCorrect: false }))
      correctAnswer = JSON.stringify(choices.map(c => c.id))
      break
    }
  }

  return { rowNum, question: { type, content, imageUrl, choices, correctAnswer, timeLimit, points }, error }
}

// ─── 템플릿 다운로드 ─────────────────────────────────────────────────────────

export function downloadTemplate(): void {
  // 메인 시트 헤더
  const headers = [
    '번호', '문제유형', '문제내용', '이미지URL',
    '선택지1', '선택지2', '선택지3', '선택지4', '선택지5', '선택지6',
    '정답', '제한시간(초)', '배점',
  ]

  // 예시 데이터
  const examples = [
    [1, '객관식', '$x^2 - 5x + 6 = 0$의 해는?', '',
      'x=1, x=2', 'x=2, x=3', 'x=3, x=4', 'x=1, x=4', '', '',
      '2', 30, 100],
    [2, 'OX', '피타고라스 정리에서 $a^2 + b^2 = c^2$이다.', '',
      '', '', '', '', '', '',
      'O', 20, 100],
    [3, '주관식', '$\\sqrt{16}$의 값은?', '',
      '', '', '', '', '', '',
      '4', 30, 100],
    [4, '다지선다', '소수(Prime number)를 모두 고르시오.', '',
      '2', '3', '4', '5', '6', '7',
      '1,2,4,6', 45, 200],
    [5, '순서배열', '다음 분수를 작은 것부터 올바른 순서대로 배열하시오. (선택지를 올바른 순서로 입력)', '',
      '$\\frac{1}{4}$', '$\\frac{1}{3}$', '$\\frac{1}{2}$', '$\\frac{2}{3}$', '', '',
      '', 60, 200],
  ]

  const ws = XLSX.utils.aoa_to_sheet([headers, ...examples])
  ws['!cols'] = [
    { wch: 5 }, { wch: 10 }, { wch: 45 }, { wch: 30 },
    { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 },
    { wch: 15 }, { wch: 12 }, { wch: 8 },
  ]

  // 작성 가이드 시트
  const guideHeaders = ['문제유형', '설명', '정답 입력 방법', '예시']
  const guideData = [
    ['객관식', '보기 중 1개만 정답', '정답 선택지의 번호 (1~6)', '2'],
    ['다지선다', '보기 중 여러 개가 정답', '쉼표로 구분된 번호들', '1,3,4'],
    ['주관식', '학생이 텍스트로 직접 입력', '정답 텍스트 그대로', '4'],
    ['OX', 'O 또는 X 선택', 'O 또는 X (대소문자 무관)', 'O'],
    ['순서배열', '항목을 올바른 순서로 나열', '선택지를 올바른 순서로 입력 (정답 칸 비워도 됨)', ''],
    ['', '', '', ''],
    ['※ 수식 입력 방법', '', '', ''],
    ['인라인 수식', '$...$ 으로 감싸기', '', '$x^2+1$'],
    ['디스플레이 수식', '$$...$$ 으로 감싸기', '', '$$\\frac{a}{b}$$'],
    ['이미지', '이미지URL 칸에 직접 URL 입력', '', 'https://example.com/img.png'],
  ]
  const wsGuide = XLSX.utils.aoa_to_sheet([guideHeaders, ...guideData])
  wsGuide['!cols'] = [{ wch: 12 }, { wch: 28 }, { wch: 30 }, { wch: 25 }]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '문제')
  XLSX.utils.book_append_sheet(wb, wsGuide, '작성 가이드')
  XLSX.writeFile(wb, 'QuizBattleK_문제템플릿.xlsx')
}

// ─── 문제 세트 → 엑셀 다운로드 (업로드와 동일 포맷) ─────────────────────────

const TYPE_TO_KOR: Record<QuestionType, string> = {
  multiple_choice: '객관식',
  multi_select: '다지선다',
  short_answer: '주관식',
  ox: 'OX',
  ordering: '순서배열',
}

export function exportQuestionsToExcel(title: string, questions: Question[]): void {
  const headers = [
    '번호', '문제유형', '문제내용', '이미지URL',
    '선택지1', '선택지2', '선택지3', '선택지4', '선택지5', '선택지6',
    '정답', '제한시간(초)', '배점',
  ]

  const rows = questions.map((q, idx) => {
    const typeKor = TYPE_TO_KOR[q.type] || '객관식'
    const isOx = q.type === 'ox'
    const isShort = q.type === 'short_answer'

    const choiceCols = [0, 1, 2, 3, 4, 5].map(i => {
      if (isOx || isShort) return ''
      return q.choices[i]?.text ?? ''
    })

    let answer = ''
    if (isShort) {
      answer = q.correctAnswer ?? ''
    } else if (isOx) {
      const correct = q.choices.find(c => c.isCorrect)
      answer = correct ? correct.id.toUpperCase() : ''
    } else if (q.type === 'multiple_choice') {
      const ci = q.choices.findIndex(c => c.isCorrect)
      answer = ci >= 0 ? String(ci + 1) : ''
    } else if (q.type === 'multi_select') {
      answer = q.choices
        .map((c, i) => (c.isCorrect ? i + 1 : -1))
        .filter(i => i > 0)
        .join(',')
    }

    return [
      idx + 1,
      typeKor,
      q.content,
      q.imageUrl ?? '',
      ...choiceCols,
      answer,
      q.timeLimit ?? 30,
      q.points ?? 100,
    ]
  })

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  ws['!cols'] = [
    { wch: 5 }, { wch: 10 }, { wch: 48 }, { wch: 28 },
    { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 16 },
    { wch: 12 }, { wch: 12 }, { wch: 8 },
  ]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '문제')

  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${String(now.getFullYear()).slice(-2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`
  const safeTitle = (title || '문제세트').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_') || '문제세트'

  XLSX.writeFile(wb, `${safeTitle}_${stamp}.xlsx`)
}
