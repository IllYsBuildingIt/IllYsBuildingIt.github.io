(function () {
    const VIEW_STORAGE_KEY = 'shipsharp_view_mode';

    function getWorkerUrl() {
        return (document.body.getAttribute('data-worker-url') || '').replace(/\/+$/, '');
    }

    function getBasePrefix() {
        const bp = (document.body.getAttribute('data-base-path') || '/').trim();
        if (bp === '/' || !bp) return '';
        return bp.replace(/\/+$/, '');
    }

    function applyViewMode(mode) {
        const normalized = mode === 'dev' ? 'dev' : 'client';
        document.body.setAttribute('data-view-mode', normalized);

        document.querySelectorAll('[data-set-view]').forEach(function (btn) {
            const active = btn.getAttribute('data-set-view') === normalized;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        try {
            localStorage.setItem(VIEW_STORAGE_KEY, normalized);
        } catch (e) { }
    }

    function initViewToggle() {
        let initial = 'client';
        try {
            const saved = localStorage.getItem(VIEW_STORAGE_KEY);
            if (saved === 'dev' || saved === 'client') {
                initial = saved;
            }
        } catch (e) { }

        applyViewMode(initial);

        document.querySelectorAll('[data-set-view]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                applyViewMode(btn.getAttribute('data-set-view'));
            });
        });
    }

    function initProbeButton() {
        const btn = document.getElementById('run-probe-btn');
        const out = document.getElementById('probe-output');
        if (!btn || !out) return;

        btn.addEventListener('click', async function () {
            const workerUrl = getWorkerUrl();
            const endpoint = workerUrl ? (workerUrl + '/api/probe') : '/?handler=Probe';
            btn.disabled = true;
            btn.textContent = 'Probing...';
            out.textContent = '> GET ' + endpoint + ' ...';

            try {
                const resp = await fetch(endpoint);
                const data = await resp.json();
                const counts = typeof data.shippedCount === 'number'
                    ? ('Records: ' + data.shippedCount + ' shipped, ' + data.drydockCount + ' drydock, ' + data.serviceCount + ' services\n')
                    : ('Visitors: ' + data.uniqueVisitors + ' unique (' + data.totalPageViews + ' views)\n');
                out.textContent =
                    data.status + ' | ' + data.runtime + '\n' +
                    'DB: ' + data.dbProvider + ' (' + data.dbQueryMs + ' ms)\n' +
                    counts +
                    'Time: ' + data.utcTimestamp;
            } catch (e) {
                out.textContent = 'ERR // Unable to reach ' + endpoint;
            } finally {
                btn.disabled = false;
                btn.textContent = 'Run Probe';
            }
        });
    }

    async function initEdgeVisitorCounter() {
        const workerUrl = getWorkerUrl();
        const counterEl = document.getElementById('visitor-counter');
        if (!workerUrl || !counterEl) return;

        try {
            const resp = await fetch(workerUrl + '/api/visit', { method: 'POST' });
            if (!resp.ok) return;
            const data = await resp.json();
            if (typeof data.uniqueVisitors === 'number') {
                const count = data.uniqueVisitors;
                counterEl.textContent = count.toLocaleString() + (count === 1 ? ' visitor' : ' visitors');
            }
        } catch (e) { }
    }

    function initCategoryFilters() {
        const filterButtons = document.querySelectorAll('[data-filter-category]');
        const cards = document.querySelectorAll('[data-project-card]');
        const emptyState = document.getElementById('shipped-empty-state');
        if (!filterButtons.length) return;

        filterButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                const category = btn.getAttribute('data-filter-category') || 'All';

                filterButtons.forEach(function (b) {
                    b.classList.toggle('is-active', b === btn);
                });

                let visibleCount = 0;
                cards.forEach(function (card) {
                    const cardCat = card.getAttribute('data-category') || '';
                    const matches = category === 'All' || cardCat.toLowerCase() === category.toLowerCase();
                    card.classList.toggle('hidden', !matches);
                    if (matches) visibleCount++;
                });

                if (emptyState) {
                    emptyState.classList.toggle('hidden', visibleCount > 0);
                }
            });
        });
    }

    function buildSchematicNode(p) {
        const cat = (p.category || 'Web Apps').toLowerCase();
        const stack = p.techStack || [];
        const wrap = document.createElement('div');
        wrap.className = 'w-full h-full p-6 flex flex-col justify-between bg-[#0D0F13]';

        if (cat === 'apis') {
            wrap.innerHTML =
                '<div class="flex items-center justify-between font-mono-tech text-[#9CA3AF]">' +
                '<span>GATEWAY // ' + escapeHtml(p.slug) + '</span>' +
                '<span class="text-[#22C55E]">HTTP 200</span></div>' +
                '<div class="grid grid-cols-3 gap-3 items-center my-auto">' +
                '<div class="p-3 bg-[#111317] border border-[#22262E]"><div class="font-mono-tech text-[10px] text-[#9CA3AF]">INGRESS</div><div class="font-mono text-xs text-[#F3F4F6] mt-1">/v1/gateway</div></div>' +
                '<div class="p-3 bg-[#111317] border border-[#38BDF8]"><div class="font-mono-tech text-[10px] text-[#38BDF8]">MIDDLEWARE</div><div class="font-mono text-xs text-[#F3F4F6] mt-1">' + escapeHtml(stack[1] || 'RateLimit') + '</div></div>' +
                '<div class="p-3 bg-[#111317] border border-[#22262E]"><div class="font-mono-tech text-[10px] text-[#9CA3AF]">UPSTREAM</div><div class="font-mono text-xs text-[#F3F4F6] mt-1">Cluster OK</div></div>' +
                '</div>' +
                '<div class="font-mono text-[11px] text-[#9CA3AF] pt-2 border-t border-[#22262E]">' + escapeHtml(p.primaryLanguage || 'C#') + ' Service</div>';
        } else if (cat === 'engines & 3d') {
            wrap.innerHTML =
                '<div class="flex items-center justify-between font-mono-tech text-[#9CA3AF]">' +
                '<span>ENGINE // ' + escapeHtml(p.slug) + '</span>' +
                '<span class="text-[#38BDF8]">' + escapeHtml(stack[2] || '3D') + '</span></div>' +
                '<div class="grid grid-cols-3 gap-3 items-center my-auto">' +
                '<div class="p-3 bg-[#111317] border border-[#22262E]"><div class="font-mono-tech text-[10px] text-[#9CA3AF]">CORE</div><div class="font-mono text-xs text-[#F3F4F6] mt-1">Math / Assets</div></div>' +
                '<div class="p-3 bg-[#111317] border border-[#38BDF8]"><div class="font-mono-tech text-[10px] text-[#38BDF8]">PIPELINE</div><div class="font-mono text-xs text-[#F3F4F6] mt-1">' + escapeHtml(stack[1] || '.NET') + '</div></div>' +
                '<div class="p-3 bg-[#111317] border border-[#22262E]"><div class="font-mono-tech text-[10px] text-[#9CA3AF]">OUTPUT</div><div class="font-mono text-xs text-[#F3F4F6] mt-1">Viewport</div></div>' +
                '</div>' +
                '<div class="font-mono text-[11px] text-[#9CA3AF] pt-2 border-t border-[#22262E]">' + escapeHtml(p.primaryLanguage || 'C#') + ' Runtime</div>';
        } else if (cat === 'tools') {
            wrap.innerHTML =
                '<div class="flex items-center justify-between font-mono-tech text-[#9CA3AF] pb-2 border-b border-[#22262E]">' +
                '<span>TTY // ' + escapeHtml(p.slug) + '</span><span>' + escapeHtml(p.primaryLanguage || 'C#') + '</span></div>' +
                '<div class="font-mono text-xs space-y-1.5 my-auto py-2">' +
                '<div class="text-[#9CA3AF]">$ <span class="text-[#F3F4F6]">' + escapeHtml(p.slug) + ' --verify</span></div>' +
                '<div class="text-[#22C55E]">[OK] Runtime initialized (' + escapeHtml(stack[1] || '.NET 10') + ')</div>' +
                '<div class="text-[#38BDF8]">[SYS] ' + escapeHtml(stack[2] || 'Host channel') + ' attached</div>' +
                '</div>' +
                '<div class="font-mono-tech text-[#9CA3AF] pt-2 border-t border-[#22262E]">' + (p.isInDrydock ? 'Drydock ' + p.drydockProgress + '%' : 'Release Build') + '</div>';
        } else {
            wrap.innerHTML =
                '<div class="flex items-center justify-between font-mono-tech text-[#9CA3AF] pb-2 border-b border-[#22262E]">' +
                '<span>UI // ' + escapeHtml(p.title) + '</span><span class="text-[#38BDF8]">SSR</span></div>' +
                '<div class="border border-[#22262E] bg-[#111317] divide-y divide-[#22262E] my-auto font-mono text-[11px]">' +
                '<div class="px-3 py-1.5 flex items-center justify-between text-[#9CA3AF] bg-[#0A0B0D]"><span>RECORD</span><span>STATE</span></div>' +
                '<div class="px-3 py-1.5 flex items-center justify-between text-[#F3F4F6]"><span>#OP-204 &bull; Client Onboarding</span><span class="text-[#22C55E]">ACTIVE</span></div>' +
                '<div class="px-3 py-1.5 flex items-center justify-between text-[#F3F4F6]"><span>#OP-205 &bull; Ledger Sync</span><span class="text-[#38BDF8]">QUEUED</span></div>' +
                '</div>' +
                '<div class="font-mono-tech text-[#9CA3AF] pt-2 border-t border-[#22262E]">Razor Pages &rarr; EF Core &rarr; SQLite</div>';
        }
        return wrap;
    }

    function initProjectModal() {
        const modal = document.getElementById('project-modal');
        const dataEl = document.getElementById('projects-json-data');
        if (!modal || !dataEl) return;

        let projects = [];
        try {
            projects = JSON.parse(dataEl.textContent || '[]');
        } catch (e) {
            return;
        }

        const projectMap = new Map(projects.map(function (p) { return [String(p.id), p]; }));

        const elCategory = document.getElementById('modal-category');
        const elStatus = document.getElementById('modal-status');
        const elTitle = document.getElementById('modal-title');
        const elThumb = document.getElementById('modal-thumb-container');
        const elClient = document.getElementById('modal-client-summary');
        const elDev = document.getElementById('modal-dev-notes');
        const elStack = document.getElementById('modal-tech-stack');
        const elDemoLink = document.getElementById('modal-demo-link');
        const elRepoLink = document.getElementById('modal-repo-link');
        const elPageLink = document.getElementById('modal-page-link');

        function openModal(projectId) {
            const p = projectMap.get(String(projectId));
            if (!p) return;

            elCategory.textContent = p.category || 'Project';
            if (p.isInDrydock) {
                elStatus.textContent = 'Drydock ' + p.drydockProgress + '%';
                elStatus.className = 'px-2 py-1 border border-[#22262E] bg-[#0A0B0D] text-[#38BDF8]';
            } else {
                elStatus.textContent = 'Shipped';
                elStatus.className = 'px-2 py-1 border border-[#22262E] bg-[#0A0B0D] text-[#22C55E]';
            }

            elTitle.textContent = p.title;
            elClient.textContent = p.clientSummary || '';
            elDev.textContent = p.devArchitectureNotes || 'Modular .NET architecture with strict domain boundaries.';

            elThumb.innerHTML = '';
            if (p.thumbnailUrl) {
                const img = document.createElement('img');
                img.src = p.thumbnailUrl;
                img.alt = p.title;
                img.className = 'w-full h-full object-cover';
                elThumb.appendChild(img);
            } else {
                elThumb.appendChild(buildSchematicNode(p));
            }

            elStack.innerHTML = '';
            (p.techStack || []).forEach(function (tech) {
                const pill = document.createElement('span');
                pill.className = 'font-mono-tech px-2 py-1 bg-[#0A0B0D] border border-[#22262E] text-[#F3F4F6]';
                pill.textContent = tech;
                elStack.appendChild(pill);
            });
            if (p.primaryLanguage) {
                const lang = document.createElement('span');
                lang.className = 'font-mono-tech px-2 py-1 bg-[#0A0B0D] border border-[#22262E] text-[#38BDF8]';
                lang.textContent = p.primaryLanguage;
                elStack.appendChild(lang);
            }
            if (p.starsCount > 0) {
                const stars = document.createElement('span');
                stars.className = 'font-mono-tech px-2 py-1 bg-[#0A0B0D] border border-[#22262E] text-[#9CA3AF]';
                stars.textContent = p.starsCount + ' stars';
                elStack.appendChild(stars);
            }

            if (p.liveDemoUrl) {
                elDemoLink.href = p.liveDemoUrl;
                elDemoLink.classList.remove('hidden');
            } else {
                elDemoLink.classList.add('hidden');
            }

            if (p.gitHubUrl) {
                elRepoLink.href = p.gitHubUrl;
                elRepoLink.classList.remove('hidden');
            } else {
                elRepoLink.classList.add('hidden');
            }

            elPageLink.href = getBasePrefix() + '/projects/' + encodeURIComponent(p.slug);

            modal.classList.remove('hidden');
            modal.classList.add('flex');
            document.body.classList.add('overflow-hidden');
        }

        function closeModal() {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            document.body.classList.remove('overflow-hidden');
        }

        document.querySelectorAll('[data-open-project]').forEach(function (trigger) {
            trigger.addEventListener('click', function (e) {
                if (e.target.closest('a')) return;
                openModal(trigger.getAttribute('data-open-project'));
            });
        });

        modal.querySelectorAll('[data-close-modal]').forEach(function (btn) {
            btn.addEventListener('click', closeModal);
        });

        modal.addEventListener('click', function (e) {
            if (e.target === modal) closeModal();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
                closeModal();
            }
        });
    }

    function initServiceCommissionLinks() {
        const serviceSelect = document.getElementById('Commission_ServiceType');
        const nameInput = document.getElementById('Commission_SenderName');
        const commissionSection = document.getElementById('commission');
        const scopeTitle = document.getElementById('selected-scope-title');
        const scopeRate = document.getElementById('selected-scope-rate');
        if (!serviceSelect || !commissionSection) return;

        function syncScopePreview() {
            const opt = serviceSelect.options[serviceSelect.selectedIndex];
            if (!opt) return;
            if (scopeTitle) scopeTitle.textContent = opt.value;
            if (scopeRate) scopeRate.textContent = opt.getAttribute('data-rate') || 'CUSTOM';
        }

        serviceSelect.addEventListener('change', syncScopePreview);
        syncScopePreview();

        document.querySelectorAll('[data-commission-service]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const serviceTitle = btn.getAttribute('data-commission-service');
                if (serviceTitle) {
                    const matched = Array.from(serviceSelect.options).find(function (opt) {
                        return opt.value.toLowerCase() === serviceTitle.toLowerCase();
                    });
                    if (matched) {
                        serviceSelect.value = matched.value;
                        syncScopePreview();
                    }
                }
                commissionSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                setTimeout(function () {
                    if (nameInput) nameInput.focus();
                }, 350);
            });
        });
    }

    function initCommissionForm() {
        const form = document.getElementById('commission-form');
        const formWrapper = document.getElementById('commission-form-wrapper');
        const receiptEl = document.getElementById('ticket-receipt');
        const errorBox = document.getElementById('commission-error');
        const submitBtn = document.getElementById('commission-submit-btn');
        const resetBtn = document.getElementById('ticket-reset-btn');
        if (!form || !formWrapper || !receiptEl) return;

        form.addEventListener('submit', async function (e) {
            e.preventDefault();
            if (errorBox) {
                errorBox.classList.add('hidden');
                errorBox.textContent = '';
            }

            const originalText = submitBtn ? submitBtn.innerHTML : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Submitting...';
            }

            try {
                const workerUrl = getWorkerUrl();
                const formData = new FormData(form);
                let response;

                if (workerUrl) {
                    response = await fetch(workerUrl + '/api/commission', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({
                            senderName: formData.get('Commission.SenderName') || '',
                            senderEmail: formData.get('Commission.SenderEmail') || '',
                            serviceType: formData.get('Commission.ServiceType') || '',
                            budgetRange: formData.get('Commission.BudgetRange') || '',
                            brief: formData.get('Commission.Brief') || ''
                        })
                    });
                } else {
                    response = await fetch(form.getAttribute('action') || '/?handler=Commission', {
                        method: 'POST',
                        body: formData,
                        headers: {
                            'X-Requested-With': 'XMLHttpRequest'
                        }
                    });
                }

                const data = await response.json();
                if (!response.ok || !data.ok) {
                    let msg = data.message || 'Unable to submit build ticket.';
                    if (data.errors) {
                        const firstError = Object.values(data.errors).flat()[0];
                        if (firstError) msg = firstError;
                    }
                    if (errorBox) {
                        errorBox.textContent = msg;
                        errorBox.classList.remove('hidden');
                    }
                    return;
                }

                document.getElementById('receipt-ticket-code').textContent = '#' + data.ticketCode;
                document.getElementById('receipt-timestamp').textContent = data.createdAt;
                document.getElementById('receipt-status').textContent = data.status;
                document.getElementById('receipt-sender').textContent = data.senderName + ' (' + data.senderEmail + ')';
                document.getElementById('receipt-service').textContent = data.serviceType;
                document.getElementById('receipt-budget').textContent = data.budgetRange;
                document.getElementById('receipt-brief').textContent = data.brief;

                formWrapper.classList.add('hidden');
                receiptEl.classList.remove('hidden');
            } catch (err) {
                if (errorBox) {
                    errorBox.textContent = 'Network error while creating ticket. Please try again.';
                    errorBox.classList.remove('hidden');
                }
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalText;
                }
            }
        });

        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                form.reset();
                receiptEl.classList.add('hidden');
                formWrapper.classList.remove('hidden');
            });
        }
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function initScrollProgressBar() {
        const bar = document.getElementById('scroll-progress-bar');
        if (!bar) return;

        let ticking = false;
        function update() {
            const doc = document.documentElement;
            const scrollTop = window.scrollY || doc.scrollTop || 0;
            const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
            const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
            bar.style.width = pct.toFixed(2) + '%';
            ticking = false;
        }

        function onScroll() {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        update();
    }

    document.addEventListener('DOMContentLoaded', function () {
        initScrollProgressBar();
        initViewToggle();
        initProbeButton();
        initEdgeVisitorCounter();
        initCategoryFilters();
        initProjectModal();
        initServiceCommissionLinks();
        initCommissionForm();
    });
})();
