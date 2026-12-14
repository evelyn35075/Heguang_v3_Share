# 禾光洋食｜互動式語音訂位與辨識實驗（第 3 版）

👉 **[點此直接開啟線上互動訂位網頁 ↗](https://evelyn35075.github.io/Heguang_v3_Share/)**

> 本專案為課堂模擬系統，不會送出真實訂位。體驗時請全程使用虛構姓氏與範例電話 `0912-345-678`。

---

## 線上互動版功能（GitHub Pages）

打開連結即可免安裝直接體驗：
- **語音／文字／按鈕訂位**：支援瀏覽器繁體中文語音辨識（建議 Chrome / Edge）、鍵盤輸入與快速按鈕。
- **原版助手語音播報**：直接在瀏覽器中拼接並播放專案內附的 `zh-TW-HsiaoChenNeural` 語音片段。
- **16 句語音範例（Q01–Q16）**：點選左下角「語音範例」即可試聽合成語音並自動進行訂位流程。
- **Whisper 辨識實測結果**：點選頁首「辨識實測」可查看 `tiny`、`base`、`small` 三個模型在合成語音（144 次）與真人麥克風（33 次）的實測數據。

## 本機完整版（離線 Whisper 辨識與錄音實驗）

若需在本機執行離線 `faster-whisper`（`tiny` / `base` / `small`）推論或進行自己的麥克風錄音校正實驗：
1. 下載本 Repository，確保 `Heguang_Whisper_Start.ipynb` 與 `Heguang_files_v3/` 資料夾位於同一目錄。
2. 以本機 JupyterLab 或 VS Code 開啟 `Heguang_Whisper_Start.ipynb`。
3. 選擇 Python 3.11 或 3.12 核心並執行「全部執行」（詳細步驟見 `README.txt`）。
