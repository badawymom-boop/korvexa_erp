/* korvexa-manufacturing.js v1.0 — منظومة التصنيع والإنتاج الاحترافية (BOM Builder + أوامر التصنيع + التكاليف الصناعية + الربط المخزني والمحاسبي) */
(function () {
  'use strict';

  function postMfgJournal(app, date, ref, memo, lines) {
    var d = app.db;
    var no = (d.settings.jrPrefix || 'JR-') + String(d.settings.jrNext || (d.journal.length + 1));
    d.settings.jrNext = (d.settings.jrNext || d.journal.length + 1) + 1;
    d.journal.unshift({
      id: 'jr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      no: no,
      date: date || new Date().toISOString().slice(0, 10),
      ref: ref || '',
      memo: memo || '',
      lines: lines || []
    });
  }

  function nextMfgCode(arr, prefix, startNum) {
    var max = startNum || 100;
    (arr || []).forEach(function (item) {
      var m = String(item.code || item.no || '').match(/(\d+)$/);
      if (m && Number(m[1]) > max) max = Number(m[1]);
    });
    return prefix + (max + 1);
  }

  function initManufacturingSuite() {
    var app = window.Korvexa;
    if (!app || app._mfgSuiteV1Done) return;
    app._mfgSuiteV1Done = true;

    // =========================================================
    // 1. شاشة قوائم مواد الإنتاج (BOM List + Builder)
    // =========================================================
    app.modules.boms = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      if (!Array.isArray(d.boms)) d.boms = [];
      if (!Array.isArray(d.workstations)) d.workstations = [{ code: 'WS-01', name: 'خط التجميع الرئيسي', hourlyCost: 50 }];

      var editBomIdx = -1;
      var bomLines = [];

      function calcBomTotalCost(bom) {
        var matCost = (bom.materials || []).reduce(function (s, m) {
          var p = (d.products || []).find(function (x) { return x.id === m.productId; });
          var unitCost = p ? Number(p.costPrice || 0) : Number(m.unitCost || 0);
          return s + (Number(m.qty || 0) * unitCost);
        }, 0);
        var extraCost = Number(bom.overheadCost || 0);
        return matCost + extraCost;
      }

      function renderBomsScreen() {
        var prodOpts = '<option value="">-- اختر المنتج الرئيسي --</option>' +
          (d.products || []).map(function (p) {
            return '<option value="' + p.id + '">' + p.name + ' (' + (p.code || '') + ')</option>';
          }).join('');

        var filterProdOpts = '<option value="ALL">الكل (جميع المنتجات)</option>' +
          (d.products || []).map(function (p) {
            return '<option value="' + p.id + '">' + p.name + '</option>';
          }).join('');

        var filterMatOpts = '<option value="ALL">الكل (جميع المواد الخام)</option>' +
          (d.products || []).map(function (p) {
            return '<option value="' + p.id + '">' + p.name + '</option>';
          }).join('');

        var wsOpts = '<option value="">-- اختر محطة العمل --</option>' +
          d.workstations.map(function (w) {
            return '<option value="' + w.name + '">' + w.name + ' (' + w.hourlyCost + '/ساعة)</option>';
          }).join('');

        var filterWsOpts = '<option value="ALL">جميع محطات العمل</option>' +
          d.workstations.map(function (w) {
            return '<option value="' + w.name + '">' + w.name + '</option>';
          }).join('');

        container.innerHTML =
          /* الشريط العلوي */
          '<div class="page-header">' +
            '<div>' +
              '<h2 class="page-title">🏭 قوائم مواد الإنتاج (Bill of Materials — BOM)</h2>' +
              '<div style="font-size:.82rem;color:#64748b;">إدارة تركيبات التصنيع، الخامات المطلوبة، وحساب التكلفة المعيارية للإنتاج</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" id="btnNewBomOpen" class="btn btn-primary">+ أضف قائمة مواد الإنتاج</button>' +
              '<button type="button" class="btn btn-info" onclick="Korvexa.navigate(\'mfg_orders\')">⚙️ أوامر التصنيع</button>' +
              '<button type="button" class="btn btn-light" onclick="KorvexaPrint.printHTML(\'قوائم مواد الإنتاج\', document.getElementById(\'bomTableWrap\').innerHTML)">🖨️ طباعة</button>' +
            '</div>' +
          '</div>' +

          /* نموذج إنشاء / تعديل قائمة مواد الإنتاج (BOM Builder) */
          '<div id="bomFormCard" class="card" style="display:none;border:2px solid var(--primary);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:10px;margin-bottom:14px;">' +
              '<h3 style="margin:0;color:var(--primary-dark);" id="bomFormTitle">➕ إنشاء قائمة مواد إنتاج جديدة</h3>' +
              '<button type="button" class="btn btn-light" onclick="document.getElementById(\'bomFormCard\').style.display=\'none\'">✖ إغلاق</button>' +
            '</div>' +

            '<div style="display:grid;grid-template-columns:1fr 1.5fr 1.5fr 1fr;gap:10px;margin-bottom:14px;">' +
              '<div><label style="font-size:.78rem;font-weight:700;">كود القائمة (تلقائي)</label><input id="bmCode" class="form-control" readonly style="background:#f8fafc;font-weight:800;"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">اسم قائمة الإنتاج *</label><input id="bmName" class="form-control" placeholder="مثال: تصنيع كرسي خشب مودرن"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">المنتج الرئيسي الناتج *</label><select id="bmMainProd" class="form-control">' + prodOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">كمية الإنتاج المعيارية *</label><input id="bmOutQty" type="number" class="form-control" value="1" min="0.001" step="0.001"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">محطة العمل / خط الإنتاج</label><select id="bmWorkstation" class="form-control">' + wsOpts + '</select></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">تكاليف صناعية إضافية (كهرباء/عمالة)</label><input id="bmOverhead" type="number" class="form-control" value="0" step="0.01"></div>' +
              '<div><label style="font-size:.78rem;font-weight:700;">الحالة</label><select id="bmStatus" class="form-control"><option value="نشط">نشط</option><option value="غير نشط">غير نشط</option></select></div>' +
              '<div style="display:flex;align-items:center;padding-top:18px;"><label style="font-weight:700;font-size:.82rem;"><input type="checkbox" id="bmIsDefault" checked> قائمة افتراضية للمنتج</label></div>' +
            '</div>' +

            '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:14px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
                '<b style="font-size:.88rem;color:#0f172a;">🧱 المواد الخام والمكونات الداخلة في التصنيع:</b>' +
                '<button type="button" id="btnAddBomMatLine" class="btn btn-info" style="padding:4px 12px;font-size:.8rem;">+ إضافة مادة خام</button>' +
              '</div>' +
              '<table class="kv-table"><thead><tr><th style="width:42%;">المادة الخام / الصنف</th><th style="width:16%;">الكمية المطلوبة</th><th style="width:16%;">تكلفة الوحدة</th><th style="width:18%;">الإجمالي</th><th style="width:8%;">حذف</th></tr></thead>' +
                '<tbody id="bmLinesBody"></tbody>' +
              '</table>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px dashed #cbd5e1;">' +
                '<span style="font-size:.82rem;color:#64748b;">تُحسب التكلفة تلقائياً من أسعار تكلفة الخامات بالمخزن + التكاليف الإضافية</span>' +
                '<div style="font-size:1.05rem;font-weight:900;color:#059669;">إجمالي تكلفة القائمة: <span id="bmTotalCostDisplay">0.00</span> ' + cur + '</div>' +
              '</div>' +
            '</div>' +

            '<button type="button" id="btnSaveBom" class="btn btn-primary" style="padding:9px 24px;">💾 حفظ واعتماد قائمة مواد الإنتاج</button>' +
          '</div>' +

          /* بطاقة البحث والتصفية المتقدمة (مطابقة للصورة) */
          '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
              '<b style="font-size:.88rem;color:#475569;">🔍 بحث وتصفية</b>' +
              '<button type="button" id="btnToggleBomAdv" class="btn btn-light" style="padding:4px 10px;font-size:.78rem;">⚙️ بحث متقدم</button>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.75rem;font-weight:700;">الاسم أو الكود</label><input id="fbKey" class="form-control" placeholder="ابحث بالاسم أو #BOM..."></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">المنتج الرئيسي</label><select id="fbMainProd" class="form-control">' + filterProdOpts + '</select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">المواد الخام الداخلة</label><select id="fbMat" class="form-control">' + filterMatOpts + '</select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">الحالة</label><select id="fbStatus" class="form-control"><option value="ALL">الكل</option><option value="نشط">نشط</option><option value="غير نشط">غير نشط</option></select></div>' +
            '</div>' +
            '<div id="fbAdvRow" style="display:none;grid-template-columns:1fr 1fr 2fr;gap:10px;margin-bottom:10px;">' +
              '<div><label style="font-size:.75rem;font-weight:700;">محطة العمل</label><select id="fbWs" class="form-control">' + filterWsOpts + '</select></div>' +
              '<div><label style="font-size:.75rem;font-weight:700;">التصنيف</label><select id="fbDefault" class="form-control"><option value="ALL">الكل</option><option value="yes">الافتراضية فقط</option></select></div>' +
              '<div></div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
              '<button type="button" id="fbResetBtn" class="btn btn-light" style="font-size:.8rem;">إعادة تعيين</button>' +
              '<button type="button" id="fbSearchBtn" class="btn btn-primary" style="font-size:.8rem;">بحث</button>' +
            '</div>' +
          '</div>' +

          /* جدول قوائم مواد الإنتاج الاحترافي */
          '<div class="card" id="bomTableWrap"></div>';
        function redrawBomLines() {
          var tbody = document.getElementById('bmLinesBody');
          if (!tbody) return;
          var matOpts = '<option value="">-- اختر الخامة --</option>' +
            (d.products || []).map(function (p) {
              return '<option value="' + p.id + '" data-cost="' + (p.costPrice || 0) + '">' + p.name + ' (' + (p.baseUnit || p.unit || 'قطعة') + ' - متاح: ' + p.qty + ')</option>';
            }).join('');

          tbody.innerHTML = bomLines.length ? bomLines.map(function (ln, idx) {
            var lineTotal = Number(ln.qty || 0) * Number(ln.unitCost || 0);
            return '<tr>' +
              '<td><select class="form-control bm-mat-sel" data-idx="' + idx + '">' + matOpts + '</select></td>' +
              '<td><input type="number" class="form-control bm-mat-qty" data-idx="' + idx + '" value="' + ln.qty + '" min="0.001" step="0.001"></td>' +
              '<td><input type="number" class="form-control bm-mat-cost" data-idx="' + idx + '" value="' + ln.unitCost + '" step="0.01"></td>' +
              '<td><b>' + lineTotal.toFixed(2) + '</b></td>' +
              '<td><button type="button" class="btn btn-danger bm-mat-del" data-idx="' + idx + '" style="padding:3px 8px;">✖</button></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="5" style="text-align:center;padding:12px;color:#64748b;">اضغط "+ إضافة مادة خام" لتحديد مكونات التصنيع.</td></tr>';

          tbody.querySelectorAll('.bm-mat-sel').forEach(function (sel) {
            var i = Number(sel.getAttribute('data-idx'));
            sel.value = bomLines[i].productId || '';
            sel.onchange = function () {
              var opt = sel.options[sel.selectedIndex];
              bomLines[i].productId = sel.value;
              bomLines[i].productName = opt ? opt.textContent.split(' (')[0] : '';
              bomLines[i].unitCost = opt ? Number(opt.getAttribute('data-cost') || 0) : 0;
              redrawBomLines();
            };
          });

          tbody.querySelectorAll('.bm-mat-qty').forEach(function (inp) {
            var i = Number(inp.getAttribute('data-idx'));
            inp.oninput = function () {
              bomLines[i].qty = Number(inp.value || 0);
              updateBomTotalHeader();
            };
          });

          tbody.querySelectorAll('.bm-mat-cost').forEach(function (inp) {
            var i = Number(inp.getAttribute('data-idx'));
            inp.oninput = function () {
              bomLines[i].unitCost = Number(inp.value || 0);
              updateBomTotalHeader();
            };
          });

          tbody.querySelectorAll('.bm-mat-del').forEach(function (btn) {
            btn.onclick = function () {
              bomLines.splice(Number(btn.getAttribute('data-idx')), 1);
              redrawBomLines();
            };
          });

          updateBomTotalHeader();
        }

        function updateBomTotalHeader() {
          var matSum = bomLines.reduce(function (s, l) { return s + (Number(l.qty || 0) * Number(l.unitCost || 0)); }, 0);
          var ovh = Number((document.getElementById('bmOverhead') && document.getElementById('bmOverhead').value) || 0);
          var disp = document.getElementById('bmTotalCostDisplay');
          if (disp) disp.textContent = (matSum + ovh).toFixed(2);
        }

        document.getElementById('bmOverhead').oninput = updateBomTotalHeader;
        document.getElementById('btnAddBomMatLine').onclick = function () {
          bomLines.push({ productId: '', productName: '', qty: 1, unitCost: 0 });
          redrawBomLines();
        };

        document.getElementById('btnNewBomOpen').onclick = function () {
          editBomIdx = -1;
          bomLines = [{ productId: '', productName: '', qty: 1, unitCost: 0 }];
          document.getElementById('bomFormTitle').textContent = '➕ إنشاء قائمة مواد إنتاج جديدة';
          document.getElementById('bmCode').value = nextMfgCode(d.boms, 'BOM-', 100);
          document.getElementById('bmName').value = '';
          document.getElementById('bmOutQty').value = 1;
          document.getElementById('bmOverhead').value = 0;
          redrawBomLines();
          document.getElementById('bomFormCard').style.display = 'block';
        };

        document.getElementById('btnSaveBom').onclick = function () {
          var nm = document.getElementById('bmName').value.trim();
          var pid = document.getElementById('bmMainProd').value;
          var outQ = Number(document.getElementById('bmOutQty').value || 1);
          if (!nm || !pid || outQ <= 0) { alert('يرجى إدخال اسم القائمة واختيار المنتج الرئيسي وكمية الإنتاج'); return; }

          var mainP = (d.products || []).find(function (p) { return p.id === pid; });
          var validLines = bomLines.filter(function (l) { return l.productId && Number(l.qty) > 0; });

          var bomObj = {
            id: (editBomIdx >= 0 && d.boms[editBomIdx]) ? d.boms[editBomIdx].id : ('bom_' + Date.now().toString(36)),
            code: document.getElementById('bmCode').value,
            name: nm,
            mainProductId: pid,
            mainProductName: mainP ? mainP.name : '',
            mainProductCode: mainP ? (mainP.code || '') : '',
            mainProductUnit: mainP ? (mainP.baseUnit || mainP.unit || 'قطعة') : 'قطعة',
            outputQty: outQ,
            workstation: document.getElementById('bmWorkstation').value,
            overheadCost: Number(document.getElementById('bmOverhead').value || 0),
            status: document.getElementById('bmStatus').value,
            isDefault: document.getElementById('bmIsDefault').checked,
            materials: validLines
          };

          if (editBomIdx >= 0) d.boms[editBomIdx] = bomObj;
          else d.boms.unshift(bomObj);

          appRef.saveDB();
          renderBomsScreen();
        };

        function drawBomsTable() {
          var key = (document.getElementById('fbKey').value || '').toLowerCase();
          var fProd = document.getElementById('fbMainProd').value;
          var fMat = document.getElementById('fbMat').value;
          var fSt = document.getElementById('fbStatus').value;
          var fWs = document.getElementById('fbWs').value;
          var fDef = document.getElementById('fbDefault').value;

          var rows = d.boms.filter(function (b) {
            if (key && ((b.name || '') + ' ' + (b.code || '') + ' ' + (b.mainProductName || '')).toLowerCase().indexOf(key) === -1) return false;
            if (fProd !== 'ALL' && b.mainProductId !== fProd) return false;
            if (fMat !== 'ALL' && !(b.materials || []).some(function (m) { return m.productId === fMat; })) return false;
            if (fSt !== 'ALL' && b.status !== fSt) return false;
            if (fWs !== 'ALL' && b.workstation !== fWs) return false;
            if (fDef === 'yes' && !b.isDefault) return false;
            return true;
          });

          document.getElementById('bomTableWrap').innerHTML =
            '<table class="kv-table"><thead><tr><th>الاسم والكود</th><th>المنتج الرئيسي</th><th>كمية الإنتاج</th><th>التكلفة الإجمالية</th><th>الحالة</th><th>افتراضي</th><th>إجراءات</th></tr></thead><tbody>' +
            (rows.length ? rows.map(function (b) {
              var idx = d.boms.indexOf(b);
              var totCost = calcBomTotalCost(b);
              return '<tr>' +
                '<td><b>' + b.name + '</b><br><small style="color:#64748b;">#' + b.code + '</small></td>' +
                '<td><b>' + b.mainProductName + '</b><br><small style="color:#64748b;">' + (b.mainProductCode || '') + '</small></td>' +
                '<td><b>' + b.outputQty + '</b><br><small style="color:#64748b;">' + (b.mainProductUnit || 'قطعة') + '</small></td>' +
                '<td><b style="color:#059669;">' + totCost.toFixed(2) + ' ' + cur + '</b></td>' +
                '<td><span class="badge ' + (b.status === 'نشط' ? 'badge-green' : 'badge-red') + '">' + b.status + '</span></td>' +
                '<td>' + (b.isDefault ? '✅' : '-') + '</td>' +
                '<td style="display:flex;gap:5px;flex-wrap:wrap;">' +
                  '<button type="button" class="btn btn-primary" style="padding:4px 10px;font-size:.76rem;" data-makeorder="' + idx + '">⚙️ إنشاء أمر تصنيع</button>' +
                  '<button type="button" class="btn btn-info" style="padding:4px 9px;font-size:.76rem;" data-editbom="' + idx + '">✏️ تعديل</button>' +
                  '<button type="button" class="btn btn-danger" style="padding:4px 9px;font-size:.76rem;" data-delbom="' + idx + '">🗑️</button>' +
                '</td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="7" style="text-align:center;padding:26px;color:#64748b;">لا توجد قوائم مواد إنتاج مسجلة. اضغط "+ أضف قائمة مواد الإنتاج" للبدء.</td></tr>') +
            '</tbody></table>';

          // إنشاء أمر تصنيع فوري من قائمة الإنتاج
          document.querySelectorAll('[data-makeorder]').forEach(function (btn) {
            btn.onclick = function () {
              var bom = d.boms[Number(btn.getAttribute('data-makeorder'))];
              var qtyStr = prompt('أدخل الكمية المطلوب تصنيعها من [' + bom.mainProductName + ']:', bom.outputQty || 1);
              var targetQty = Number(qtyStr || 0);
              if (targetQty <= 0) return;

              var ratio = targetQty / Number(bom.outputQty || 1);
              var scaledMats = (bom.materials || []).map(function (m) {
                var p = (d.products || []).find(function (x) { return x.id === m.productId; });
                return {
                  productId: m.productId,
                  productName: p ? p.name : m.productName,
                  unit: p ? (p.baseUnit || p.unit || 'قطعة') : 'قطعة',
                  qty: Number((Number(m.qty || 0) * ratio).toFixed(4)),
                  unitCost: p ? Number(p.costPrice || 0) : Number(m.unitCost || 0)
                };
              });

              var moNo = nextMfgCode(d.mfgOrders, d.settings.moPrefix || 'MO-', 600);
              d.mfgOrders = d.mfgOrders || [];
              d.mfgOrders.unshift({
                id: 'mo_' + Date.now().toString(36),
                no: moNo,
                date: new Date().toISOString().slice(0, 10),
                bomId: bom.id,
                bomName: bom.name,
                mainProductId: bom.mainProductId,
                mainProductName: bom.mainProductName,
                mainProductUnit: bom.mainProductUnit || 'قطعة',
                plannedQty: targetQty,
                producedQty: 0,
                overheadCost: Number((Number(bom.overheadCost || 0) * ratio).toFixed(2)),
                materials: scaledMats,
                materialsIssued: false,
                issueVoucherNo: '',
                receiptVoucherNo: '',
                targetWarehouse: '',
                completedDate: '',
                status: 'قيد التشغيل'
              });

              appRef.saveDB();
              appRef.toast('✅ تم إنشاء أمر التصنيع #' + moNo);
              appRef.navigate('mfg_orders');
            };
          });

          document.querySelectorAll('[data-editbom]').forEach(function (btn) {
            btn.onclick = function () {
              editBomIdx = Number(btn.getAttribute('data-editbom'));
              var b = d.boms[editBomIdx];
              document.getElementById('bomFormTitle').textContent = '✏️ تعديل قائمة مواد الإنتاج: ' + b.name;
              document.getElementById('bmCode').value = b.code;
              document.getElementById('bmName').value = b.name;
              document.getElementById('bmMainProd').value = b.mainProductId;
              document.getElementById('bmOutQty').value = b.outputQty;
              document.getElementById('bmWorkstation').value = b.workstation || '';
              document.getElementById('bmOverhead').value = b.overheadCost || 0;
              document.getElementById('bmStatus').value = b.status || 'نشط';
              document.getElementById('bmIsDefault').checked = !!b.isDefault;
              bomLines = JSON.parse(JSON.stringify(b.materials || []));
              redrawBomLines();
              document.getElementById('bomFormCard').style.display = 'block';
              window.scrollTo({ top: 0, behavior: 'smooth' });
            };
          });

          document.querySelectorAll('[data-delbom]').forEach(function (btn) {
            btn.onclick = function () {
              if (!confirm('حذف قائمة مواد الإنتاج؟')) return;
              d.boms.splice(Number(btn.getAttribute('data-delbom')), 1);
              appRef.saveDB();
              drawBomsTable();
            };
          });
        }

        document.getElementById('btnToggleBomAdv').onclick = function () {
          var r = document.getElementById('fbAdvRow');
          r.style.display = r.style.display === 'none' ? 'grid' : 'none';
        };
        document.getElementById('fbSearchBtn').onclick = drawBomsTable;
        document.getElementById('fbKey').oninput = drawBomsTable;
        document.getElementById('fbResetBtn').onclick = function () {
          document.getElementById('fbKey').value = '';
          document.getElementById('fbMainProd').value = 'ALL';
          document.getElementById('fbMat').value = 'ALL';
          document.getElementById('fbStatus').value = 'ALL';
          document.getElementById('fbWs').value = 'ALL';
          document.getElementById('fbDefault').value = 'ALL';
          drawBomsTable();
        };

        drawBomsTable();
      }

      renderBomsScreen();
    };

    // =========================================================
    // 2. شاشة أوامر التصنيع بمراحلها + صرف اختياري بإذن مخزني + استلام للمخزن + تقرير التكلفة التفصيلي
    // =========================================================
    app.modules.mfg_orders = function (container, appRef) {
      var d = appRef.db;
      var cur = (d.settings && d.settings.currency) || 'ج.م';
      d.mfgOrders = d.mfgOrders || [];
      d.warehouses = d.warehouses || [{ id: 'wh_main', name: 'المخزن الرئيسي' }];
      var whOpts = d.warehouses.map(function (w) { return '<option value="' + w.name + '">' + w.name + '</option>'; }).join('');

      container.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h2 class="page-title">⚙️ أوامر التصنيع ومراحل الإنتاج والتكاليف</h2>' +
            '<div style="font-size:.82rem;color:#64748b;">صرف الخامات الاختياري بإذن مخزني مسلسل، استلام الإنتاج التام بمخزن وتاريخ محدد، وتحليل تكلفة القطعة</div>' +
          '</div>' +
          '<button type="button" class="btn btn-primary" onclick="Korvexa.navigate(\'boms\')">+ أمر تصنيع من قوائم الإنتاج</button>' +
        '</div>' +

        /* نافذة استلام الإنتاج التام في المخزن المحدد (تظهر عند إكمال أمر التصنيع) */
        '<div id="moCompleteModal" class="card" style="display:none;border:2px solid #059669;background:#ecfdf5;">' +
          '<h3 style="margin:0 0 12px;color:#065f46;" id="moCompleteTitle">✅ استلام الإنتاج التام وإصدار إذن إضافة مخزني</h3>' +
          '<input type="hidden" id="moCompleteIdx">' +
          '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr auto auto;gap:10px;align-items:end;">' +
            '<div><label style="font-size:.78rem;font-weight:700;">المخزن / المستودع المستلم للإنتاج التام *</label><select id="moTargetWh" class="form-control">' + whOpts + '</select></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">تاريخ الاستلام الفعلي *</label><input id="moReceiveDate" type="date" class="form-control" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
            '<div><label style="font-size:.78rem;font-weight:700;">الكمية التامة المستلمة *</label><input id="moActualQty" type="number" class="form-control" min="0.001" step="0.001"></div>' +
            '<button type="button" id="btnConfirmMoReceive" class="btn btn-primary">📥 اعتماد الاستلام وإصدار الإذن</button>' +
            '<button type="button" class="btn btn-light" onclick="document.getElementById(\'moCompleteModal\').style.display=\'none\'">إلغاء</button>' +
          '</div>' +
        '</div>' +

        /* بطاقة تقرير التكلفة التفصيلي بعد انتهاء أمر التصنيع */
        '<div id="moCostReportCard" class="card" style="display:none;border:2px solid #2563eb;"></div>' +

        /* جدول أوامر التصنيع */
        '<div class="card">' +
          '<table class="kv-table"><thead><tr><th>رقم الأمر</th><th>التاريخ</th><th>المنتج التام</th><th>الكمية</th><th>حالة الخامات</th><th>حالة الأمر</th><th>إجراءات المراحل والتكلفة</th></tr></thead><tbody>' +
          (d.mfgOrders.length ? d.mfgOrders.map(function (mo, idx) {
            var isDone = (mo.status === 'مكتمل');
            return '<tr>' +
              '<td><b>#' + mo.no + '</b><br><small style="color:#64748b;">' + (mo.bomName || '') + '</small></td>' +
              '<td>' + mo.date + '</td>' +
              '<td><b>' + mo.mainProductName + '</b></td>' +
              '<td><b>' + (isDone ? mo.producedQty : mo.plannedQty) + '</b> ' + (mo.mainProductUnit || '') + '</td>' +
              '<td>' + (mo.materialsIssued
                ? '<span class="badge badge-green">✔ مصروفة (' + mo.issueVoucherNo + ')</span>'
                : '<span class="badge badge-amber">لم تُصرف من المخزن</span>') + '</td>' +
              '<td><span class="badge ' + (isDone ? 'badge-green' : 'badge-blue') + '">' + mo.status + '</span></td>' +
              '<td style="display:flex;gap:5px;flex-wrap:wrap;">' +
                (!isDone && !mo.materialsIssued ? '<button type="button" class="btn btn-info" style="padding:4px 9px;font-size:.75rem;" data-issuemat="' + idx + '">📦 صرف خامات (اختياري)</button>' : '') +
                (!isDone ? '<button type="button" class="btn btn-primary" style="padding:4px 9px;font-size:.75rem;" data-finishmo="' + idx + '">✅ إتمام واستلام بالمخزن</button>' : '') +
                '<button type="button" class="btn btn-light" style="padding:4px 9px;font-size:.75rem;" data-costsheet="' + idx + '">📊 بطاقة التكلفة والأذون</button>' +
              '</td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:#64748b;">لا توجد أوامر تصنيع مسجلة بعد.</td></tr>') +
          '</tbody></table>' +
        '</div>';

      // 1. مرحلة صرف الخامات الاختيارية بإذن مخزني مسلسل ومكود
      container.querySelectorAll('[data-issuemat]').forEach(function (btn) {
        btn.onclick = function () {
          var idx = Number(btn.getAttribute('data-issuemat'));
          var mo = d.mfgOrders[idx];
          if (!confirm('هل تريد سحب الخامات المطلوبة لأمر التصنيع #' + mo.no + ' من المخزن وإصدار إذن صرف مخزني مسلسل؟')) return;

          var vchNo = (d.settings.vchPrefix || 'VCH-') + 'OUT-' + String(d.settings.vchNext || (d.vouchers.length + 101));
          d.settings.vchNext = (d.settings.vchNext || d.vouchers.length + 101) + 1;
          var today = new Date().toISOString().slice(0, 10);
          var totalMatCost = 0;

          (mo.materials || []).forEach(function (m) {
            var p = (d.products || []).find(function (x) { return x.id === m.productId; });
            var cogs = 0;
            if (p) {
              if (window.KorvexaInventoryMath && typeof window.KorvexaInventoryMath.issueStock === 'function') {
                cogs = window.KorvexaInventoryMath.issueStock(p, m.qty);
              } else {
                p.qty = Math.max(0, Number(p.qty || 0) - Number(m.qty || 0));
                cogs = Number(m.qty || 0) * Number(p.costPrice || m.unitCost || 0);
              }
              m.unitCost = Number(m.qty) > 0 ? Number((cogs / Number(m.qty)).toFixed(4)) : Number(m.unitCost || 0);

              d.stockMoves = d.stockMoves || [];
              d.stockMoves.unshift({
                id: 'sm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
                date: today,
                type: 'out',
                ref: vchNo,
                productId: p.id,
                productName: p.name,
                qty: Number(m.qty),
                unitCost: m.unitCost,
                balanceAfter: p.qty,
                note: 'صرف خامات لأمر تصنيع #' + mo.no
              });
            } else {
              cogs = Number(m.qty || 0) * Number(m.unitCost || 0);
            }
            totalMatCost += cogs;
          });

          d.vouchers.unshift({
            no: vchNo,
            date: today,
            type: 'out',
            note: 'إذن صرف خامات لأمر تصنيع #' + mo.no + ' (' + mo.mainProductName + ')'
          });

          if (totalMatCost > 0) {
            postMfgJournal(appRef, today, vchNo, 'صرف خامات تشغيل أمر تصنيع #' + mo.no, [
              { code: '1205', debit: Number(totalMatCost.toFixed(2)), credit: 0, memo: 'خامات تحت التشغيل #' + mo.no },
              { code: '1104', debit: 0, credit: Number(totalMatCost.toFixed(2)), memo: 'صرف خامات بإذن ' + vchNo }
            ]);
          }

          mo.materialsIssued = true;
          mo.issueVoucherNo = vchNo;
          appRef.saveDB();
          appRef.toast('📦 تم صرف الخامات بإذن مخزني #' + vchNo);
          appRef.navigate('mfg_orders');
        };
      });

      // 2. فتح نافذة اختيار المخزن وتاريخ الاستلام عند إكمال أمر التصنيع
      container.querySelectorAll('[data-finishmo]').forEach(function (btn) {
        btn.onclick = function () {
          var idx = Number(btn.getAttribute('data-finishmo'));
          var mo = d.mfgOrders[idx];
          document.getElementById('moCompleteIdx').value = idx;
          document.getElementById('moCompleteTitle').textContent = '✅ إتمام واستلام الإنتاج التام لأمر #' + mo.no + ' (' + mo.mainProductName + ')';
          document.getElementById('moActualQty').value = mo.plannedQty;
          document.getElementById('moCompleteModal').style.display = 'block';
          window.scrollTo({ top: 0, behavior: 'smooth' });
        };
      });

      // تأكيد الاستلام في المستودع وإصدار إذن الإضافة الثاني
      document.getElementById('btnConfirmMoReceive').onclick = function () {
        var idx = Number(document.getElementById('moCompleteIdx').value);
        var mo = d.mfgOrders[idx];
        var whName = document.getElementById('moTargetWh').value;
        var recDate = document.getElementById('moReceiveDate').value;
        var actualQty = Number(document.getElementById('moActualQty').value || 0);
        if (!whName || !recDate || actualQty <= 0) { alert('يرجى تحديد المستودع وتاريخ الاستلام والكمية'); return; }

        var inVchNo = (d.settings.vchPrefix || 'VCH-') + 'IN-' + String(d.settings.vchNext || (d.vouchers.length + 101));
        d.settings.vchNext = (d.settings.vchNext || d.vouchers.length + 101) + 1;

        var matTotal = (mo.materials || []).reduce(function (s, m) { return s + (Number(m.qty || 0) * Number(m.unitCost || 0)); }, 0);
        var grandOrderCost = matTotal + Number(mo.overheadCost || 0);
        var unitFinalCost = grandOrderCost / actualQty;

        var mainProd = (d.products || []).find(function (p) { return p.id === mo.mainProductId; });
        if (mainProd) {
          if (window.KorvexaInventoryMath && typeof window.KorvexaInventoryMath.receiveStock === 'function') {
            window.KorvexaInventoryMath.receiveStock(mainProd, actualQty, unitFinalCost, recDate);
          } else {
            mainProd.qty = Number(mainProd.qty || 0) + actualQty;
            mainProd.costPrice = Number(unitFinalCost.toFixed(4));
          }

          d.stockMoves = d.stockMoves || [];
          d.stockMoves.unshift({
            id: 'sm_' + Date.now().toString(36),
            date: recDate,
            type: 'in',
            ref: inVchNo,
            productId: mainProd.id,
            productName: mainProd.name,
            qty: actualQty,
            unitCost: Number(unitFinalCost.toFixed(4)),
            balanceAfter: mainProd.qty,
            note: 'استلام إنتاج تام من أمر تصنيع #' + mo.no + ' في (' + whName + ')'
          });
        }

        d.vouchers.unshift({
          no: inVchNo,
          date: recDate,
          type: 'in',
          note: 'إذن إضافة إنتاج تام أمر #' + mo.no + ' إلى (' + whName + ')'
        });

        if (grandOrderCost > 0) {
          postMfgJournal(appRef, recDate, inVchNo, 'استلام إنتاج تام أمر #' + mo.no + ' في ' + whName, [
            { code: '1104', debit: Number(grandOrderCost.toFixed(2)), credit: 0, memo: 'إضافة إنتاج تام بإذن ' + inVchNo },
            { code: mo.materialsIssued ? '1205' : '5104', debit: 0, credit: Number(grandOrderCost.toFixed(2)), memo: 'إقفال تكلفة أمر التصنيع #' + mo.no }
          ]);
        }

        mo.status = 'مكتمل';
        mo.producedQty = actualQty;
        mo.targetWarehouse = whName;
        mo.completedDate = recDate;
        mo.receiptVoucherNo = inVchNo;
        mo.totalOrderCost = Number(grandOrderCost.toFixed(2));
        mo.unitFinalCost = Number(unitFinalCost.toFixed(4));

        appRef.saveDB();
        appRef.toast('🎉 تم استلام الإنتاج التام بإذن #' + inVchNo);
        appRef.navigate('mfg_orders');
      };

      // 3. عرض بطاقة التكلفة التفصيلية والأذون المخزنية لأمر التصنيع
      container.querySelectorAll('[data-costsheet]').forEach(function (btn) {
        btn.onclick = function () {
          var mo = d.mfgOrders[Number(btn.getAttribute('data-costsheet'))];
          var matTotal = (mo.materials || []).reduce(function (s, m) { return s + (Number(m.qty || 0) * Number(m.unitCost || 0)); }, 0);
          var totCost = matTotal + Number(mo.overheadCost || 0);
          var qtyBase = Number(mo.producedQty || mo.plannedQty || 1);
          var perUnit = totCost / qtyBase;

          var card = document.getElementById('moCostReportCard');
          card.style.display = 'block';
          card.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:10px;margin-bottom:14px;">' +
              '<h3 style="margin:0;color:#1e3a8a;">📊 بطاقة التكلفة الفعلية والأذون المخزنية — أمر تصنيع #' + mo.no + '</h3>' +
              '<div style="display:flex;gap:8px;">' +
                '<button type="button" class="btn btn-info" onclick="KorvexaPrint.printHTML(\'بطاقة تكلفة أمر تصنيع #' + mo.no + '\', document.getElementById(\'moCostReportCard\').innerHTML)">🖨️ طباعة البطاقة</button>' +
                '<button type="button" class="btn btn-light" onclick="document.getElementById(\'moCostReportCard\').style.display=\'none\'">✖ إغلاق</button>' +
              '</div>' +
            '</div>' +

            '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px;">' +
              '<div style="background:#f8fafc;padding:12px;border-radius:8px;border:1px solid #e2e8f0;"><div style="font-size:.76rem;color:#64748b;">إذن صرف الخامات</div><b>' + (mo.materialsIssued ? mo.issueVoucherNo : 'لم يُصرف من المخزن') + '</b></div>' +
              '<div style="background:#f8fafc;padding:12px;border-radius:8px;border:1px solid #e2e8f0;"><div style="font-size:.76rem;color:#64748b;">إذن استلام الإنتاج التام</div><b>' + (mo.receiptVoucherNo || 'قيد التشغيل') + ' (' + (mo.targetWarehouse || '-') + ')</b></div>' +
              '<div style="background:#ecfdf5;padding:12px;border-radius:8px;border:1px solid #a7f3d0;"><div style="font-size:.76rem;color:#065f46;">التكلفة الإجمالية للإنتاج</div><b style="font-size:1.15rem;color:#059669;">' + totCost.toFixed(2) + ' ' + cur + '</b></div>' +
              '<div style="background:#eff6ff;padding:12px;border-radius:8px;border:1px solid #bfdbfe;"><div style="font-size:.76rem;color:#1e40af;">تكلفة القطعة الواحدة</div><b style="font-size:1.15rem;color:#2563eb;">' + perUnit.toFixed(2) + ' ' + cur + '</b></div>' +
            '</div>' +

            '<h4 style="margin:0 0 8px;">1️⃣ بيان الخامات المنصرفة / المستخدمة:</h4>' +
            '<table class="kv-table" style="margin-bottom:14px;"><thead><tr><th>المادة الخام</th><th>الكمية</th><th>تكلفة الوحدة</th><th>الإجمالي</th></tr></thead><tbody>' +
              (mo.materials || []).map(function (m) {
                return '<tr><td><b>' + m.productName + '</b></td><td>' + m.qty + ' ' + (m.unit || '') + '</td><td>' + Number(m.unitCost || 0).toFixed(2) + '</td><td><b>' + (Number(m.qty || 0) * Number(m.unitCost || 0)).toFixed(2) + '</b></td></tr>';
              }).join('') +
              '<tr><td colspan="3"><b>التكاليف الصناعية الإضافية (كهرباء / عمالة / تشغيل)</b></td><td><b>' + Number(mo.overheadCost || 0).toFixed(2) + '</b></td></tr>' +
            '</tbody></table>' +

            '<h4 style="margin:0 0 8px;">2️⃣ بيان الإنتاج التام المستلم بالمخزن:</h4>' +
            '<table class="kv-table"><thead><tr><th>المنتج التام</th><th>المخزن المستلم</th><th>تاريخ الاستلام</th><th>الكمية المستلمة</th><th>تكلفة القطعة</th><th>إجمالي القيمة</th></tr></thead><tbody>' +
              '<tr><td><b>' + mo.mainProductName + '</b></td><td>' + (mo.targetWarehouse || 'لم يُستلم بعد') + '</td><td>' + (mo.completedDate || '-') + '</td><td><b>' + qtyBase + ' ' + (mo.mainProductUnit || '') + '</b></td><td><b>' + perUnit.toFixed(2) + '</b></td><td><b style="color:#059669;">' + totCost.toFixed(2) + ' ' + cur + '</b></td></tr>' +
            '</tbody></table>';

          window.scrollTo({ top: 0, behavior: 'smooth' });
        };
      });
    };

    // =========================================================
    // 3. محطات العمل + خطط الإنتاج + التكاليف غير المباشرة
    // =========================================================
    app.modules.workstations = function (container, appRef) {
      var d = appRef.db;
      d.workstations = d.workstations || [];
      container.innerHTML =
        '<div class="page-header"><h2 class="page-title">🔧 محطات العمل وخطوط الإنتاج</h2></div>' +
        '<div class="card" style="display:grid;grid-template-columns:1.5fr 1fr auto;gap:10px;">' +
          '<input id="wsNm" class="form-control" placeholder="اسم خط الإنتاج / المحطة"><input id="wsCost" type="number" class="form-control" placeholder="تكلفة الساعة"><button id="wsAdd" class="btn btn-primary">+ إضافة محطة</button>' +
        '</div>' +
        '<div class="card"><table class="kv-table"><thead><tr><th>الكود</th><th>المحطة</th><th>تكلفة التشغيل / ساعة</th></tr></thead><tbody>' +
          d.workstations.map(function (w) { return '<tr><td><b>' + w.code + '</b></td><td><b>' + w.name + '</b></td><td>' + w.hourlyCost + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
      document.getElementById('wsAdd').onclick = function () {
        var nm = document.getElementById('wsNm').value.trim(); if (!nm) return;
        d.workstations.push({ code: nextMfgCode(d.workstations, 'WS-', 0), name: nm, hourlyCost: Number(document.getElementById('wsCost').value || 0) });
        appRef.saveDB(); appRef.navigate('workstations');
      };
    };

    app.modules.production_plans = function (c, a) { a.navigate('mfg_orders'); };
    app.modules.indirect_costs = function (c, a) { a.navigate('workstations'); };

    if (app.db && ['boms', 'mfg_orders', 'workstations'].indexOf(localStorage.getItem('kv_last_route')) !== -1) {
      app.navigate(localStorage.getItem('kv_last_route'));
    }
  }

  initManufacturingSuite();
})();
