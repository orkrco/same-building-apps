import Link from "next/link";

export default function NotFound() {
  return (
    <main className="sheet">
      <h1>이 주소에는 회사가 없습니다</h1>
      <p>문서가 바뀌어 겹치는 회사에서 빠졌을 수 있습니다. 첫 화면에서 쓰는 앱을 켜고 다시 찾아 보세요.</p>
      <p className="back"><Link href="/">첫 화면으로</Link></p>
    </main>
  );
}
