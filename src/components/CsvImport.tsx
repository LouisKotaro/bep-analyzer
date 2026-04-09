'use client'

import { useRef } from 'react'
import { MfMonthlyData, parseMfCloudPL } from '../lib/mfImporter'

interface Props {
  onImport: (data: MfMonthlyData) => void
}

export default function CsvImport({ onImport }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const buffer = await file.arrayBuffer()

    let text: string
    try {
      const decoder = new TextDecoder('shift-jis')
      text = decoder.decode(buffer)
    } catch {
      text = await file.text()
    }

    const data = parseMfCloudPL(text)
    if (data.annualItems.length === 0) {
      alert('CSVからデータを読み取れませんでした。MFクラウドの損益計算書（月次推移）CSVを使用してください。')
      return
    }
    onImport(data)

    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        onChange={handleFile}
        className="hidden"
        id="csv-import"
      />
      <label
        htmlFor="csv-import"
        style={{ backgroundColor: '#5D3FD3' }}
        className="inline-flex items-center px-5 py-2.5 text-sm font-medium text-white rounded hover:opacity-90 transition-all cursor-pointer"
      >
        CSV取込
      </label>
    </div>
  )
}
