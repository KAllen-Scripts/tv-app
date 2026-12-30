package com.tvapp.scanner

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PageScannerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PageScanner")

    View(PageScannerView::class) {
      Events("onMedia", "onPageStart", "onPageError")

      Prop("url") { view: PageScannerView, url: String -> view.open(url) }

      OnViewDestroys { view: PageScannerView -> view.destroy() }
    }
  }
}
