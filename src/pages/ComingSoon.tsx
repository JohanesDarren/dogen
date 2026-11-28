import { PageHeader } from '../components/PageHeader'

export function ComingSoon({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-5xl p-8">
      <PageHeader title={title} />
      <div className="card p-10 text-center text-sm text-slate-500">Halaman ini dibangun di tahap berikutnya.</div>
    </div>
  )
}
