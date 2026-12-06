// Shared state for the Quick Addr toggle feature.
//
// When active, selecting a single building immediately focuses the
// value of the `addr:housenumber` tag in the raw tag editor (adding
// the key if it is missing), so the mapper can type the number right
// away. Enter or clicking elsewhere commits it; the higher-order
// address tags are then entered manually as usual.

import { select as d3_select } from 'd3-selection';

var _active = false;

export function quickAddrActive() {
    return _active;
}

export function quickAddrSetActive(val) {
    _active = !!val;
}

var KEY = 'addr:housenumber';

// Called by modeSelect after the sidebar has been populated.
export function quickAddrMaybeFocus(context, selectedIDs) {
    if (!_active || !selectedIDs || selectedIDs.length !== 1) return;
    var entity = context.hasEntity(selectedIDs[0]);
    if (!entity || !entity.tags || !entity.tags.building || entity.tags.building === 'no') return;

    // wait for the sidebar/entity editor to finish rendering
    window.setTimeout(function() { focusHousenumber(context, entity.id); }, 50);
}

function focusHousenumber(context, entityID) {
    var ids = context.selectedIDs();
    if (ids.length !== 1 || ids[0] !== entityID) return;

    var editor = context.container().select('.entity-editor-pane .section-raw-tag-editor');
    if (editor.empty()) return;

    // make sure the "Tags" disclosure is open
    var toggle = editor.select('.hide-toggle-raw_tag_editor');
    if (!toggle.empty() && !toggle.classed('expanded')) {
        toggle.node().click();
    }

    // make sure we are in list view, not text view
    var listOption = editor.select('.raw-tag-option-list');
    if (!listOption.empty() && !listOption.classed('selected')) {
        listOption.node().click();
    }

    var rows = editor.selectAll('.tag-list .tag-row');
    var target = null;
    rows.each(function(d) {
        if (d && d.key === KEY) target = this;
    });

    if (!target) {
        // fill in the key of the empty "add tag" row and commit it
        rows.each(function(d) {
            if (!target && d && d.key === '') target = this;
        });
        if (!target) return;
        var keyInput = d3_select(target).select('input.key').node();
        if (!keyInput) return;
        keyInput.value = KEY;
        keyInput.dispatchEvent(new Event('change'));
    }

    var valueInput = d3_select(target).select('input.value').node();
    if (!valueInput) return;
    // The value combobox swallows Enter unless a suggestion is picked,
    // so make Enter commit the value by blurring the input.
    function onKeydown(e) {
        if (e.key === 'Enter' && !e.isComposing) {
            e.preventDefault();
            e.stopPropagation();
            valueInput.blur();
        }
    }
    function onBlur() {
        valueInput.removeEventListener('keydown', onKeydown, true);
        valueInput.removeEventListener('blur', onBlur);
    }
    valueInput.addEventListener('keydown', onKeydown, true);
    valueInput.addEventListener('blur', onBlur);

    valueInput.focus();
    valueInput.select();
}
