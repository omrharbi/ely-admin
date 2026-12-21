import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { Icon } from '../shared/icon/icon';
import { environment } from '../../environments/environment';
import { NAV } from './nav-items';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
  protected readonly auth = inject(AuthService);
  protected readonly brand = environment.brand;
  /** A link was followed (the mobile drawer closes). */
  readonly navigate = output<void>();

  protected readonly sections = computed(() => {
    const admin = this.auth.isAdmin();
    return NAV.map((s) => ({ ...s, items: s.items.filter((i) => admin || !i.adminOnly) })).filter(
      (s) => s.items.length > 0,
    );
  });

  protected readonly initials = computed(() =>
    (this.auth.user()?.fullName ?? '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join(''),
  );
}
