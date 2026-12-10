/**
 * 広告（Google AdSense等）の設定。
 * requirements.md §4-2・problem.txt 問題#16（審査対策）のとおり、広告コードが
 * 実際に入るまでは左右・下の空の広告枠（AdPlaceholder）自体を描画しない。
 *
 * AD_ENABLED を true にすると、AdPlaceholder（MainLayout / PublicLayout /
 * SkillSheetGuide から呼ばれている左右・下の枠）が再び描画されるようになる。
 * AdSense の審査通過後、または忍者AdMaxへの切り替え後に、このファイルの値のみを
 * 変更すればよい（他のファイルに広告の有無を判定する処理を複製しない）。
 */
export const AD_ENABLED = false;
