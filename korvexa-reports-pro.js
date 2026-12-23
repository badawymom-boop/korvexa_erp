  function syncReportsSubmenuInSidebar() {
    var sb = document.querySelector('.sidebar');
    if (!sb) return;

    // البحث المباشر عن العنصر الذي يحتوي على كلمة "التقارير" داخل السايدبار
    var repRow = null;
    var candidates = sb.querySelectorAll('div, a, li, button');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      // نتأكد أنه سطر القائمة نفسه وليس الحاوية الكبرى للسايدبار
      if (el.offsetHeight > 20 && el.offsetHeight < 65 && el.textContent.trim() === 'التقارير') {
        repRow = el;
        break;
      }
    }
    if (!repRow) return;

    var subList = document.getElementById('kvDaftraReportsSubmenu');
    if (!subList) {
      subList = document.createElement('div');
      subList.id = 'kvDaftraReportsSubmenu';
      subList.style.cssText = 'width:100%;box-sizing:border-box;background:#f8fafc;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;padding:4px 0;display:block;';

      subList.innerHTML = DAF_REPORTS.map(function (sec) {
        var isSel = (sec.id === currentSectionId && !activeSingleReport);
        return '<div class="kv-rep-subitem" data-secid="' + sec.id + '" style="padding:8px 32px 8px 12px;font-size:.82rem;font-weight:' + (isSel ? '800' : '600') + ';color:' + (isSel ? '#0284c7' : '#334155') + ';background:' + (isSel ? '#e0f2fe' : 'transparent') + ';cursor:pointer;transition:.15s;border-right:3px solid ' + (isSel ? '#0284c7' : 'transparent') + ';">' +
          sec.menuTitle +
        '</div>';
      }).join('');

      subList.querySelectorAll('.kv-rep-subitem').forEach(function (item) {
        item.onclick = function (e) {
          e.stopPropagation();
          currentSectionId = item.getAttribute('data-secid');
          activeSingleReport = null;
          syncReportsSubmenuInSidebar();
          if (window.Korvexa) window.Korvexa.navigate('reports');
        };
      });
    } else {
      subList.querySelectorAll('.kv-rep-subitem').forEach(function (item) {
        var isSel = (item.getAttribute('data-secid') === currentSectionId && !activeSingleReport);
        item.style.fontWeight = isSel ? '800' : '600';
        item.style.color = isSel ? '#0284c7' : '#334155';
        item.style.background = isSel ? '#e0f2fe' : 'transparent';
        item.style.borderRightColor = isSel ? '#0284c7' : 'transparent';
      });
    }

    subList.style.display = sidebarExpanded ? 'block' : 'none';

    // إدراج القائمة مباشرة بعد سطر "التقارير" في نفس المستوى الرأسي
    if (subList.parentNode !== repRow.parentNode || subList.previousSibling !== repRow) {
      repRow.parentNode.insertBefore(subList, repRow.nextSibling);
    }

    if (!repRow.getAttribute('data-daf-rep-bound')) {
      repRow.setAttribute('data-daf-rep-bound', '1');
      repRow.style.cursor = 'pointer';
      repRow.addEventListener('click', function () {
        sidebarExpanded = !sidebarExpanded;
        subList.style.display = sidebarExpanded ? 'block' : 'none';
      });
    }
  }
