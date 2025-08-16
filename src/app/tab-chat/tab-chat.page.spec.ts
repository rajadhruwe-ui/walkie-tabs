import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TabChatPage } from './tab-chat.page';

describe('TabChatPage', () => {
  let component: TabChatPage;
  let fixture: ComponentFixture<TabChatPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(TabChatPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
