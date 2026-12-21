import { useEffect, useState } from 'react';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import { useDataStore } from '@/src/hooks/useDataStore';
import { usePageContent } from '@/src/hooks/useSiteContent';
import { getInitials } from '@/src/utils/format';

export function OrganizationPage() {
  const pc = usePageContent('organization');
  const { periods, departments, positions, members, loading } = useDataStore();
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('');

  useEffect(() => {
    if (!selectedPeriodId && periods.length > 0) {
      const active = periods.find((p) => p.status === 'active') ?? periods[0];
      setSelectedPeriodId(active.id);
    }
  }, [periods, selectedPeriodId]);

  const activePeriod = periods.find((p) => p.id === selectedPeriodId) ?? null;
  const periodMembers = members.filter((m) => m.periodId === selectedPeriodId);

  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">{pc.kicker}</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12]">
            {pc.title}
          </h1>
          {pc.description.trim() && (
            <p className="mt-4 text-base text-[#5A5F5A] max-w-2xl leading-relaxed whitespace-pre-line">{pc.description}</p>
          )}
        </div>
      </section>

      <section className="bg-white border-b border-[#E2DACB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
          <PreviewDataNotice />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2DACB]">
            <div>
              <h2 className="text-lg font-semibold text-[#103629]">
                {activePeriod?.name ?? 'Pilih Periode'}
              </h2>
              {activePeriod && (
                <div className="mt-1 flex items-center gap-3 text-xs text-[#5A5F5A]">
                  <span className="tabular-nums">
                    Masa bakti {activePeriod.startYear}–{activePeriod.endYear}
                  </span>
                  <span aria-hidden="true">·</span>
                  <StatusLabel status={activePeriod.status} />
                </div>
              )}
            </div>

            <select
              value={selectedPeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              aria-label="Pilih periode kepengurusan"
              className="px-3.5 py-2 text-sm bg-[#FAF8F3] border border-[#E2DACB] rounded-md text-[#292D29] focus:border-[#174D38]"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <LoadingState />
          ) : periodMembers.length === 0 ? (
            <EmptyState
              title="Belum ada data pengurus"
              description="Pengurus untuk periode ini belum ditambahkan pada dashboard admin."
            />
          ) : (
            <div className="space-y-12">
              {departments.map((dept) => {
                const deptMembers = periodMembers.filter((m) => m.departmentId === dept.id);
                if (deptMembers.length === 0) return null;

                return (
                  <section key={dept.id} className="space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                      <h3 className="text-2xl font-bold text-[#103629]">{dept.name}</h3>
                      <p className="text-sm text-[#5A5F5A] max-w-xl">{dept.description}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {deptMembers.map((member) => {
                        const pos = positions.find((p) => p.id === member.positionId);
                        return (
                          <div
                            key={member.id}
                            className="bg-[#FAF8F3] border border-[#E2DACB] rounded-xl p-5 flex flex-col justify-between"
                          >
                            <div>
                              <div className="w-12 h-12 rounded-lg bg-[#174D38] text-[#F5F1E8] font-heading font-bold text-sm flex items-center justify-center mb-4">
                                {getInitials(member.name)}
                              </div>
                              <p className="text-xs font-semibold text-[#9E7E3E] mb-1">
                                {pos?.title ?? 'Pengurus'}
                              </p>
                              <h4 className="text-base font-semibold text-[#292D29]">
                                {member.name}
                              </h4>
                              <p className="mt-2 text-xs text-[#5A5F5A] leading-relaxed">
                                {member.bio}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
