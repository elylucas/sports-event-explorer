// ── Events page selectors ──────────────────────────────────────────────────

export const getPageTitle = () => cy.get('.page-title');
export const getFilterBar = () => cy.get('app-filter-bar');
export const getEventList = () => cy.get('app-event-list');
export const getEventCards = () => cy.get('app-event-card');
export const getEmptyState = () => cy.get('.empty-state');

// Toggle
export const getToggleButton = () => cy.get('app-toggle button');

// Search input
export const getSearchInput = () => cy.get('app-search-input input');

// Sport dropdown
export const getDropdownTrigger = () => cy.get('app-sport-dropdown [role="combobox"]');
export const getDropdownPanel = () => cy.get('app-sport-dropdown [role="listbox"]');
export const getDropdownSearchInput = () => cy.get('app-sport-dropdown input[type="text"]');
export const getDropdownOptions = () => cy.get('app-sport-dropdown [role="option"]');

// Paginator
export const getPaginatorNav = () => cy.get('app-paginator nav');
export const getPrevButton = () => cy.get('[aria-label="Previous page"]');
export const getNextButton = () => cy.get('[aria-label="Next page"]');
